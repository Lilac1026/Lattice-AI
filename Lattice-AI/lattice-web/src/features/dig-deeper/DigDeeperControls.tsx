import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { postDigDeeper } from '@/api/endpoints'
import { queryKeys } from '@/api/queryKeys'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Sparkles, Sliders, ChevronDown, ChevronUp, Layers, Target, Compass, RefreshCw } from 'lucide-react'
import type { Candidate } from '@/api/types'

interface DigDeeperControlsProps {
  jobId: string
  jobStatus: string
  currentTolerance: number
  candidates: Candidate[]
  currentRound?: number
}

const CANDIDATE_BUDGET_PRESETS = [50, 100, 200, 300, 500]

export function DigDeeperControls({
  jobId,
  jobStatus,
  currentTolerance,
  candidates,
  currentRound = 1,
}: DigDeeperControlsProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [expanded, setExpanded] = useState(false)
  const [candidateBudget, setCandidateBudget] = useState(200)
  const [refinementDepth, setRefinementDepth] = useState(1)
  const [targetTolerance, setTargetTolerance] = useState(currentTolerance)
  const [explorationIntensity, setExplorationIntensity] = useState(1.0)

  const topSeeds = candidates.slice(0, 3)

  const digMutation = useMutation({
    mutationFn: () =>
      postDigDeeper(jobId, {
        n_candidates: candidateBudget,
        n_rounds: refinementDepth,
        tolerance_pct: targetTolerance,
        exploration_intensity: explorationIntensity,
      }),
    onSuccess: (data) => {
      toast.success(`Dig Deeper queued (Round ${data.round_number})! Exploring ${candidateBudget} new candidates...`)
      void queryClient.invalidateQueries({ queryKey: queryKeys.job(jobId) })
      // Navigate to the child refinement job
      navigate(`/job/${data.job_id}`)
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to start refinement round')
    },
  })

  const isTerminal = jobStatus === 'done' || jobStatus === 'cancelled'
  if (!isTerminal) return null

  return (
    <Card className="rounded-xl border border-line bg-surface p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <h3 className="text-sm font-semibold text-text">
              Dig Deeper: Multi-Round Refinement
            </h3>
            <Badge variant="accent" className="text-[10px]">
              Round {currentRound + 1} Available
            </Badge>
          </div>
          <p className="text-xs text-muted">
            Explore neighboring latent lattice space seeded by your best candidates to push prediction errors lower.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-muted hover:text-text gap-1"
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Search Controls</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => digMutation.mutate()}
            disabled={digMutation.isPending}
            className="gap-1.5 shadow-sm font-medium"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${digMutation.isPending ? 'animate-spin' : ''}`} />
            {digMutation.isPending ? 'Refining in Solver...' : 'Dig Deeper'}
          </Button>
        </div>
      </div>

      {/* Seed candidates preview */}
      {topSeeds.length > 0 && (
        <div className="flex items-center gap-2 pt-1 text-xs text-muted">
          <span className="font-medium text-text">Seeding from top candidates:</span>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {topSeeds.map((c, i) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-text border border-line"
              >
                #{i + 1} ({c.match_error_pct.toFixed(1)}% error)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Expandable Advanced Controls */}
      {expanded && (
        <div className="pt-3 border-t border-line/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in text-xs">
          {/* Candidate Budget */}
          <div className="space-y-1.5">
            <label className="font-medium text-text flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-muted" /> Candidate Budget
              </span>
              <span className="font-mono text-accent">{candidateBudget}</span>
            </label>
            <div className="flex items-center gap-1">
              {CANDIDATE_BUDGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCandidateBudget(preset)}
                  className={`flex-1 rounded px-1.5 py-1 text-center font-mono text-[11px] transition-colors border ${candidateBudget === preset
                    ? 'border-accent bg-accent/15 text-accent font-semibold'
                    : 'border-line bg-surface-2 text-muted hover:text-text'
                    }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted">Additional lattices explored in this round.</p>
          </div>

          {/* Refinement Depth */}
          <div className="space-y-1.5">
            <label className="font-medium text-text flex items-center justify-between">
              <span>Refinement Depth</span>
              <span className="font-mono text-accent">{refinementDepth} round{refinementDepth > 1 ? 's' : ''}</span>
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3].map((depth) => (
                <button
                  key={depth}
                  type="button"
                  onClick={() => setRefinementDepth(depth)}
                  className={`flex-1 rounded px-1.5 py-1 text-center font-mono text-[11px] transition-colors border ${refinementDepth === depth
                    ? 'border-accent bg-accent/15 text-accent font-semibold'
                    : 'border-line bg-surface-2 text-muted hover:text-text'
                    }`}
                >
                  {depth}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted">Number of sequential solver rungs.</p>
          </div>

          {/* Target Tolerance */}
          <div className="space-y-1.5">
            <label className="font-medium text-text flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Target className="h-3.5 w-3.5 text-muted" /> Target Tolerance
              </span>
              <span className="font-mono text-accent">{targetTolerance}%</span>
            </label>
            <input
              type="range"
              min="1"
              max="20"
              step="0.5"
              value={targetTolerance}
              onChange={(e) => setTargetTolerance(parseFloat(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <p className="text-[10px] text-muted">Acceptable error threshold for passing targets.</p>
          </div>

          {/* Exploration Intensity */}
          <div className="space-y-1.5">
            <label className="font-medium text-text flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Compass className="h-3.5 w-3.5 text-muted" /> Exploration Intensity
              </span>
              <span className="font-mono text-accent">{explorationIntensity.toFixed(1)}x</span>
            </label>
            <input
              type="range"
              min="0.2"
              max="2.0"
              step="0.1"
              value={explorationIntensity}
              onChange={(e) => setExplorationIntensity(parseFloat(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-muted">
              <span>0.2x (Focused)</span>
              <span>1.0x</span>
              <span>2.0x (Broad)</span>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
