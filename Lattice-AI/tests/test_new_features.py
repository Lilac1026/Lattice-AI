"""Automated tests for the three new integrated features:
1. Dig Deeper: multi-round candidate refinement & history endpoints
2. AI Agent: status, grounded Q&A, and chat completion endpoints
3. Bone Implant Studio: anatomical presets and mechanical impedance validation
"""
import pytest
from server.ai_agent import _knowledge_fallback, ChatMessage
from server.bone_studio import ANATOMICAL_BONES, calculate_lattice_modulus
from server.dig_deeper import DigDeeperRequest
from server.schemas import DesignRequest
from server.store import create_job, init_db, save_request, save_results, get_job, get_request, get_job_results


@pytest.fixture(autouse=True)
def setup_db():
    init_db()


def test_ai_agent_knowledge_fallback():
    """Verify AI Agent responds with grounded engineering knowledge."""
    # Test lattice structure query
    reply = _knowledge_fallback([ChatMessage(role="user", content="What is a lattice structure?")])
    assert "cellular network" in reply.lower()
    assert "octant-27" in reply

    # Test inverse design generation query
    reply = _knowledge_fallback([ChatMessage(role="user", content="How does LatticeAI generate lattice designs?")])
    assert "inverse design" in reply.lower()
    assert "vae" in reply.lower() or "solver" in reply.lower()

    # Test prediction error query
    reply = _knowledge_fallback([ChatMessage(role="user", content="What does prediction error mean?")])
    assert "match error" in reply.lower()
    assert "tolerance" in reply.lower()

    # Test Dig Deeper query
    reply = _knowledge_fallback([ChatMessage(role="user", content="How does Dig Deeper improve the search?")])
    assert "refinement" in reply.lower()
    assert "seeds" in reply.lower()

    # Test Bone Implant query
    reply = _knowledge_fallback([ChatMessage(role="user", content="How does the bone implant workflow work?")])
    assert "femur" in reply.lower()
    assert "prototyp" in reply.lower()


def test_bone_implant_studio_catalog():
    """Verify Bone Implant Studio provides anatomical presets."""
    assert len(ANATOMICAL_BONES) >= 4
    femur = next((b for b in ANATOMICAL_BONES if b["id"] == "femur"), None)
    assert femur is not None
    assert femur["cortical_modulus_gpa"] > 15.0
    assert "left" in femur["sides"]
    assert "right" in femur["sides"]


def test_bone_implant_lattice_stiffness_calculation():
    """Verify Gibson-Ashby power-law mechanical impedance calculation."""
    ti64_E = 114.0  # GPa
    # At 70% porosity (30% rel density), BCC lattice should be around 8-10 GPa (close to bone)
    bcc_E = calculate_lattice_modulus(ti64_E, 0.30, "BCC")
    assert 6.0 <= bcc_E <= 15.0

    # Octet (stretch-dominated) should have higher stiffness at same density
    octet_E = calculate_lattice_modulus(ti64_E, 0.30, "Octet")
    assert octet_E > bcc_E


def test_dig_deeper_request_validation():
    """Verify Dig Deeper request schema validation."""
    req = DigDeeperRequest(n_candidates=300, n_rounds=2, tolerance_pct=8.5, exploration_intensity=1.2)
    assert req.n_candidates == 300
    assert req.n_rounds == 2
    assert req.tolerance_pct == 8.5
    assert req.exploration_intensity == 1.2


def test_dig_deeper_parent_child_lineage():
    """Verify multi-round candidate retention and job lineage in SQLite."""
    parent_id = "j_test_parent"
    create_job(
        job_id=parent_id,
        status="done",
        stage="rank",
        progress=1.0,
        message="Completed initial search",
        meta={
            "rounds": [
                {
                    "round": 1,
                    "k": 100,
                    "best_error_pct": 12.4,
                    "matched": False,
                    "n_candidates": 100,
                    "round_seconds": 2.5,
                    "elapsed_seconds": 2.5,
                }
            ],
            "lineage": [parent_id],
        },
    )

    parent_job = get_job(parent_id)
    assert parent_job["status"] == "done"
    assert len(parent_job["rounds"]) == 1
    assert parent_job["rounds"][0]["best_error_pct"] == 12.4

    # Simulate refinement round (Dig Deeper)
    child_id = "j_test_child"
    create_job(
        job_id=child_id,
        status="done",
        stage="rank",
        progress=1.0,
        message="Completed Round 2 refinement",
        meta={
            "parent_job_id": parent_id,
            "is_dig_deeper": True,
            "round": 2,
            "rounds": [
                {
                    "round": 1,
                    "k": 100,
                    "best_error_pct": 12.4,
                    "matched": False,
                    "n_candidates": 100,
                    "round_seconds": 2.5,
                    "elapsed_seconds": 2.5,
                },
                {
                    "round": 2,
                    "k": 200,
                    "best_error_pct": 7.8,
                    "matched": True,
                    "n_candidates": 200,
                    "round_seconds": 3.8,
                    "elapsed_seconds": 6.3,
                    "improved": True,
                    "improvement_delta_pct": 4.6,
                    "total_candidates": 300,
                },
            ],
            "lineage": [parent_id, child_id],
            "total_explored": 300,
            "best_error_overall_pct": 7.8,
        },
    )

    child_job = get_job(child_id)
    assert child_job["parent_job_id"] == parent_id
    assert child_job["is_dig_deeper"] is True
    assert len(child_job["rounds"]) == 2
    assert child_job["rounds"][1]["improved"] is True
    assert child_job["rounds"][1]["improvement_delta_pct"] == 4.6
    assert child_job["rounds"][1]["best_error_pct"] == 7.8


@pytest.mark.asyncio
async def test_dig_deeper_queue_full_returns_429(monkeypatch):
    """Verify post_dig_deeper returns HTTP 429 with Retry-After: 60 when queue is full."""
    from fastapi import HTTPException
    from server import dig_deeper
    from server.jobs import QueueFull

    parent_id = "j_test_qfull_parent"
    create_job(job_id=parent_id, status="done", stage="rank", progress=1.0, message="Done")
    save_request(parent_id, {
        "material": "ti64",
        "part": {"size_mm": [40, 40, 40], "cell_mm": 10},
        "target": {"stiffness_gpa": {"x": 4.0, "y": 4.0, "z": 6.0}, "strength_mpa": {"x": 20, "y": 20, "z": None}, "max_mass_g": 60},
        "modes": {"stiffness": "about", "strength": "at_least", "weight": "at_most"},
        "tolerance_pct": 10,
        "n_results": 5,
    })

    def raise_queue_full(*args, **kwargs):
        raise QueueFull("10 jobs are already waiting; try again in a few minutes")

    monkeypatch.setattr(dig_deeper.runner, "submit", raise_queue_full)

    with pytest.raises(HTTPException) as exc_info:
        await dig_deeper.post_dig_deeper(parent_id, DigDeeperRequest(n_candidates=100, n_rounds=1))

    assert exc_info.value.status_code == 429
    assert exc_info.value.headers == {"Retry-After": "60"}


def test_cors_and_workers_config(monkeypatch):
    """Verify CORS avoids wildcard+credentials and WORKERS defaults safely <= 2."""
    from server.app import app
    from core import solver_pool

    cors_mw = next(m for m in app.user_middleware if m.cls.__name__ == "CORSMiddleware")
    assert cors_mw.kwargs["allow_credentials"] is False
    assert "*" not in cors_mw.kwargs["allow_origins"]
    assert "http://127.0.0.1:8000" in cors_mw.kwargs["allow_origins"]

    monkeypatch.delenv("WORKERS", raising=False)
    n, _ = solver_pool.pick_workers()
    assert 1 <= n <= 2

