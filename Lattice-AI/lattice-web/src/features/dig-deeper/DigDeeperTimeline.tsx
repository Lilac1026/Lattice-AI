import type { RoundInfo } from '@/api/types'
import { Check, Minus, TrendingDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface DigDeeperTimelineProps {
  rounds: RoundInfo[]
  currentRound?: number
  targetTolerance?: number
  parentJobId?: string
}

export function DigDeeperTimeline({
  rounds,
  currentRound,
  targetTolerance = 10,
  parentJobId,
}: DigDeeperTimelineProps) {
  if (rounds.length === 0) return null

  // Calculate cumulative stats
  let cumulativeCandidates = 0
  let bestOverallError = floatOr(rounds[0]?.best_error_pct, 100)

  const enrichedRounds = rounds.map((r, idx) => {
    cumulativeCandidates += r.k || r.n_candidates || 0
    if (r.best_error_pct !== null && r.best_error_pct < bestOverallError) {
      bestOverallError = r.best_error_pct
    }

    const prevRound = idx > 0 ? rounds[idx - 1] : null
    const prevErr = prevRound ? prevRound.best_error_pct : null
    const improved = prevErr !== null && r.best_error_pct !== null && r.best_error_pct < prevErr
    const delta = improved && prevErr !== null ? (prevErr - r.best_error_pct).toFixed(1) : null

    return {
      ...r,
      cumulative: cumulativeCandidates,
      improved,
      delta,
    }
  })

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-text">Search & Refinement Timeline</h3>
            {rounds.length > 1 && (
              <Badge variant="accent" className="text-[10px]">
                {rounds.length} Rounds Explored
              </Badge>
            )}
            {parentJobId && (
              <span className="text-[11px] font-mono text-muted">
                (Refined from {parentJobId.slice(0, 10)})
              </span>
            )}
          </div>
          <p className="text-xs text-muted">
            Round-by-round progress from initial generation through iterative Dig Deeper refinement.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 rounded-lg bg-surface-2 px-2.5 py-1 border border-line font-mono tabular-nums">
            <span className="text-muted">Total Explored:</span>
            <span className="font-semibold text-text">{cumulativeCandidates}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-accent/10 px-2.5 py-1 border border-accent/20 font-mono tabular-nums">
            <span className="text-muted">Best Error:</span>
            <span className="font-semibold text-accent">{bestOverallError.toFixed(1)}%</span>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line text-muted">
              <th scope="col" className="pb-2 font-medium">Round</th>
              <th scope="col" className="pb-2 font-medium">Candidates (K)</th>
              <th scope="col" className="pb-2 font-medium">Total Explored</th>
              <th scope="col" className="pb-2 font-medium">Best Error</th>
              <th scope="col" className="pb-2 font-medium">Target Tol.</th>
              <th scope="col" className="pb-2 font-medium">Improvement</th>
              <th scope="col" className="pb-2 font-medium">Status</th>
              <th scope="col" className="pb-2 font-medium">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/50 font-mono tabular-nums">
            {enrichedRounds.map((r) => {
              const isCurrent = currentRound === r.round
              return (
                <tr
                  key={r.round}
                  className={`text-text transition-colors ${isCurrent ? 'bg-accent/5 font-medium' : 'hover:bg-surface-2/50'
                    }`}
                >
                  <td className="py-2.5 font-sans font-medium flex items-center gap-1.5">
                    <span>Round {r.round}</span>
                    {r.round === 1 && (
                      <span className="rounded bg-surface-2 px-1 py-0.2 text-[10px] text-muted">
                        Initial
                      </span>
                    )}
                    {r.round > 1 && (
                      <span className="rounded bg-accent/15 px-1 py-0.2 text-[10px] text-accent">
                        Refinement
                      </span>
                    )}
                  </td>
                  <td className="py-2.5">K = {r.k}</td>
                  <td className="py-2.5 text-muted">{r.cumulative}</td>
                  <td className="py-2.5 text-accent font-medium">
                    {r.best_error_pct !== null ? `${r.best_error_pct.toFixed(1)}%` : '—'}
                  </td>
                  <td className="py-2.5 text-muted">{targetTolerance}%</td>
                  <td className="py-2.5 font-sans">
                    {r.improved ? (
                      <span className="inline-flex items-center gap-1 text-success text-[11px] font-medium bg-success/10 px-1.5 py-0.5 rounded">
                        <TrendingDown className="h-3 w-3" />
                        -{r.delta}% error
                      </span>
                    ) : r.round > 1 ? (
                      <span className="text-muted text-[11px]">Saturated</span>
                    ) : (
                      <span className="text-muted text-[11px]">Baseline</span>
                    )}
                  </td>
                  <td className="py-2.5 font-sans">
                    {r.matched ? (
                      <span className="inline-flex items-center gap-1 text-success">
                        <Check className="h-3.5 w-3.5" /> Matched
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-muted">
                        <Minus className="h-3.5 w-3.5" /> Evaluated
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-muted">
                    {r.round_seconds ? `${r.round_seconds.toFixed(1)}s` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function floatOr(val: number | null | undefined, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback
}
