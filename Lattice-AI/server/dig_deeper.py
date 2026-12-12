"""Dig Deeper: Multi-round candidate refinement service and endpoints.

Extends the inverse design search by taking top candidates from previous rounds,
generating additional candidates with focused exploration, evaluating them through
the real prediction/verification pipeline, and appending new rounds to the search history.
"""
from __future__ import annotations

import copy
import logging
import time
import uuid
from typing import Any

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

import core
from server import units
from server.finalize import finalize_candidates, rounds_info, sanitize
from server.jobs import QueueFull, dedupe_designs, rank_candidates, runner
from server.schemas import DesignRequest
from server.store import (
    create_job,
    get_job,
    get_job_results,
    get_request,
    save_request,
    save_results,
    update_job_status,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/jobs", tags=["dig-deeper"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class DigDeeperRequest(BaseModel):
    """Controls for additional refinement rounds."""
    n_candidates: int = Field(default=200, ge=20, le=1000, description="Additional candidate budget")
    n_rounds: int = Field(default=1, ge=1, le=3, description="Number of refinement rounds to run")
    tolerance_pct: float | None = Field(default=None, ge=0.1, le=50.0, description="Updated tolerance % if modified")
    exploration_intensity: float = Field(default=1.0, ge=0.1, le=2.0, description="Exploration noise intensity multiplier")


class DigDeeperResponse(BaseModel):
    """Response returned when a Dig Deeper refinement job is queued."""
    job_id: str
    status: str
    parent_job_id: str
    round_number: int
    message: str


class RoundSummary(BaseModel):
    """Comprehensive round-by-round statistics."""
    round: int
    candidates_in_round: int
    total_candidates_explored: int
    best_error_round_pct: float
    best_error_overall_pct: float
    target_tolerance_pct: float
    matched: bool
    status: str
    improved: bool
    improvement_delta_pct: float
    duration_seconds: float


class JobHistoryResponse(BaseModel):
    """Refinement history and lineage for a job chain."""
    job_id: str
    root_job_id: str
    rounds: list[dict[str, Any]]
    total_explored: int
    best_overall_error_pct: float
    lineage: list[str]


# ---------------------------------------------------------------------------
# Refinement Worker Task
# ---------------------------------------------------------------------------

class DigDeeperTask:
    """Runnable task executed by runner's background thread."""

    def __init__(
        self,
        parent_job_id: str,
        parent_req_dict: dict[str, Any],
        parent_cands: list[dict[str, Any]],
        parent_rounds: list[dict[str, Any]],
        n_candidates: int,
        n_rounds: int,
        tolerance_pct: float | None,
        exploration_intensity: float,
        lineage: list[str],
    ) -> None:
        self.parent_job_id = parent_job_id
        self.parent_req_dict = parent_req_dict
        self.parent_cands = parent_cands
        self.parent_rounds = parent_rounds
        self.n_candidates = n_candidates
        self.n_rounds = n_rounds
        self.tolerance_pct = tolerance_pct
        self.exploration_intensity = exploration_intensity
        self.lineage = lineage

    def run(self, job_id: str, should_stop: Any = None) -> None:
        stop = should_stop or (lambda: False)
        t_start = time.time()

        start_round_num = len(self.parent_rounds) + 1

        update_job_status(
            job_id,
            status="running",
            stage="search",
            progress=0.05,
            message=f"Round {start_round_num}: Initializing refinement using {len(self.parent_cands)} seeds...",
        )

        try:
            req_dict = copy.deepcopy(self.parent_req_dict)
            if self.tolerance_pct is not None:
                req_dict["tolerance_pct"] = float(self.tolerance_pct)

            design_req = DesignRequest(**req_dict)
            material = units.MATERIALS.get(design_req.material.lower())
            if material is None:
                raise ValueError(f"unknown material '{design_req.material}'")

            # Calculate ladder for this refinement pass
            step_k = max(20, self.n_candidates // max(1, self.n_rounds))
            ladder = [step_k * (i + 1) for i in range(self.n_rounds)]

            engine = core.start_engine()
            if not engine.ok:
                raise RuntimeError(engine.status.get("reason") or "models not loaded")

            if stop():
                update_job_status(job_id, status="cancelled", message="Cancelled before refinement started.")
                return

            def on_progress(ev: dict[str, Any]) -> None:
                curr_round = start_round_num + (ev.get("round", 1) - 1)
                update_job_status(
                    job_id,
                    status="running",
                    stage=ev.get("stage", "search"),
                    progress=min(0.92, (ev.get("progress", 0.1) * 0.9)),
                    message=f"Round {curr_round}: {ev.get('message', 'Exploring candidate space...')}",
                )

            # Run the real ML/Physics pipeline
            search_kwargs = {"noise": 0.05 * self.exploration_intensity}
            result = engine.run(
                design_req,
                on_progress=on_progress,
                should_stop=stop,
                ladder=ladder,
                search_kwargs=search_kwargs,
            )

            update_job_status(
                job_id,
                status="running",
                stage="rank",
                progress=0.94,
                message="Evaluating and ranking refined candidates against targets...",
            )

            # Tag newly generated candidates with their round
            new_cands = result.get("candidates", [])
            for c in new_cands:
                c["round"] = start_round_num
                c["refined_from_parent"] = self.parent_job_id

            # Ensure parent candidates have round tags
            preserved_parent_cands = []
            for pc in self.parent_cands:
                c_copy = dict(pc)
                if "round" not in c_copy:
                    c_copy["round"] = 1
                preserved_parent_cands.append(c_copy)

            # Combine: seeds + newly explored candidates
            all_cands = preserved_parent_cands + new_cands

            # Rank and finalize
            target_n = max(design_req.n_results or 5, len(preserved_parent_cands) + 3)
            ranked_top = rank_candidates(all_cands, target_n)
            final_top = finalize_candidates(
                ranked_top,
                job_id,
                design_req,
                material,
                list(design_req.part.size_mm),
                design_req.part.cell_mm,
            )

            save_results(job_id, sanitize(final_top))

            # Build detailed search round history
            prev_best_err = float("inf")
            for pr in self.parent_rounds:
                pe = pr.get("best_error_pct")
                if pe is not None and pe < prev_best_err:
                    prev_best_err = pe

            raw_engine_rounds = result.get("rounds", [])
            converted_new_rounds = rounds_info(raw_engine_rounds)

            # Re-index new rounds to reflect true sequential multi-round numbering
            accumulated_rounds = list(self.parent_rounds)
            for idx, nr in enumerate(converted_new_rounds):
                actual_round_idx = start_round_num + idx
                nr["round"] = actual_round_idx
                nr["total_candidates"] = sum(r.get("k", 0) for r in accumulated_rounds) + nr.get("k", 0)
                
                cur_err = nr.get("best_error_pct", 100.0)
                nr["improved"] = cur_err < prev_best_err
                nr["improvement_delta_pct"] = round(prev_best_err - cur_err, 2) if nr["improved"] else 0.0
                if cur_err < prev_best_err:
                    prev_best_err = cur_err
                accumulated_rounds.append(nr)

            # Overall stats
            best_overall = min((r.get("best_error_pct", 100.0) for r in accumulated_rounds), default=100.0)
            total_explored = sum(r.get("k", 0) for r in accumulated_rounds)
            matched_any = any(c.get("matches_targets") for c in final_top)

            meta = sanitize({
                "rounds": accumulated_rounds,
                "parent_job_id": self.parent_job_id,
                "is_dig_deeper": True,
                "round": start_round_num,
                "total_explored": total_explored,
                "best_error_overall_pct": best_overall,
                "lineage": self.lineage + [job_id],
                "infeasible": result.get("infeasible", False),
            })

            status_str = "done"
            if matched_any:
                msg = f"Refinement completed: Found design(s) meeting target (best error {best_overall:.1f}%)."
            else:
                msg = f"Refinement completed (Round {start_round_num}): Best error is {best_overall:.1f}%."

            update_job_status(job_id, status=status_str, stage="rank", progress=1.0, message=msg, meta=meta)

        except Exception as e:
            logger.exception("Dig Deeper execution failed")
            update_job_status(job_id, status="failed", message=f"Dig deeper refinement failed: {e!s}")


# ---------------------------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------------------------

@router.post("/{job_id}/dig-deeper", response_model=DigDeeperResponse, status_code=status.HTTP_202_ACCEPTED)
async def post_dig_deeper(job_id: str, payload: DigDeeperRequest) -> DigDeeperResponse:
    """Start an additional refinement round using the best candidates from job_id as seeds."""
    parent_job = get_job(job_id, include_candidates=True)
    if not parent_job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Job {job_id} not found")

    if parent_job.get("status") not in ("done", "cancelled"):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Job {job_id} is currently {parent_job.get('status')}; wait until it finishes to Dig Deeper.",
        )

    parent_request = get_request(job_id)
    if not parent_request:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Cannot refine job {job_id}: original target specification was not found.",
        )

    parent_cands = get_job_results(job_id)
    parent_rounds = parent_job.get("rounds") or []
    next_round_num = len(parent_rounds) + 1

    lineage = parent_job.get("lineage") or [job_id]

    new_job_id = f"j_refine_{uuid.uuid4().hex[:8]}"

    # Save request for reproducibility
    save_request(new_job_id, parent_request)

    initial_meta = sanitize({
        "parent_job_id": job_id,
        "is_dig_deeper": True,
        "round": next_round_num,
        "lineage": lineage,
        "rounds": parent_rounds,
        "target_tolerance_pct": payload.tolerance_pct or parent_request.get("tolerance_pct", 5.0),
    })

    create_job(
        job_id=new_job_id,
        status="queued",
        stage=None,
        progress=0.0,
        message=f"Round {next_round_num} queued for refinement ({payload.n_candidates} additional candidates)",
        meta=initial_meta,
    )

    task = DigDeeperTask(
        parent_job_id=job_id,
        parent_req_dict=parent_request,
        parent_cands=parent_cands,
        parent_rounds=parent_rounds,
        n_candidates=payload.n_candidates,
        n_rounds=payload.n_rounds,
        tolerance_pct=payload.tolerance_pct,
        exploration_intensity=payload.exploration_intensity,
        lineage=lineage,
    )

    try:
        runner.submit(new_job_id, task)
    except QueueFull as e:
        update_job_status(new_job_id, status="failed", message=str(e))
        raise HTTPException(status_code=429, detail=str(e), headers={"Retry-After": "60"})
    except Exception as e:
        update_job_status(new_job_id, status="failed", message=str(e))
        raise

    return DigDeeperResponse(
        job_id=new_job_id,
        status="queued",
        parent_job_id=job_id,
        round_number=next_round_num,
        message=f"Queued round {next_round_num} refinement with budget {payload.n_candidates} candidates.",
    )


@router.get("/{job_id}/history", response_model=JobHistoryResponse)
async def get_job_history(job_id: str) -> JobHistoryResponse:
    """Retrieve full multi-round history and candidate refinement lineage."""
    job = get_job(job_id, include_candidates=False)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Job {job_id} not found")

    rounds = job.get("rounds") or []
    lineage = job.get("lineage") or [job_id]
    root_job_id = lineage[0] if lineage else job_id
    total_explored = sum(r.get("k", 0) for r in rounds)
    best_err = min((r.get("best_error_pct", 100.0) for r in rounds), default=100.0)

    return JobHistoryResponse(
        job_id=job_id,
        root_job_id=root_job_id,
        rounds=rounds,
        total_explored=total_explored,
        best_overall_error_pct=best_err,
        lineage=lineage,
    )
