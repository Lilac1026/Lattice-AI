import { lazy, Suspense, useState } from 'react'
import type { Candidate, DesignRequest } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { X, ArrowRightLeft, Sparkles } from 'lucide-react'

const LatticeViewer = lazy(() => import('@/components/LatticeViewer'))

interface DigDeeperCompareModalProps {
  candidates: Candidate[]
  request: DesignRequest | null
  jobId: string
  isOpen: boolean
  onClose: () => void
}

export function DigDeeperCompareModal({
  candidates,
  isOpen,
  onClose,
}: DigDeeperCompareModalProps) {
  if (!isOpen) return null

  // Group candidates by round
  const rounds = Array.from(new Set(candidates.map((c) => c.round ?? 1))).sort((a, b) => a - b)

  // Default selection: best candidate from round 1 and best candidate from latest round
  const round1Candidates = candidates.filter((c) => (c.round ?? 1) === (rounds[0] ?? 1))
  const latestRoundCandidates = candidates.filter(
    (c) => (c.round ?? 1) === (rounds[rounds.length - 1] ?? 1),
  )

  const [selectedIdA, setSelectedIdA] = useState<string>(
    round1Candidates[0]?.id ?? candidates[0]?.id ?? '',
  )
  const [selectedIdB, setSelectedIdB] = useState<string>(
    latestRoundCandidates[0]?.id ?? candidates[1]?.id ?? candidates[0]?.id ?? '',
  )

  const candA = candidates.find((c) => c.id === selectedIdA)
  const candB = candidates.find((c) => c.id === selectedIdB)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-line bg-surface p-6 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/15 text-accent">
                <ArrowRightLeft className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-lg font-semibold text-text">
                Multi-Round Candidate Comparison
              </h2>
            </div>
            <p className="text-xs text-muted">
              Compare baseline candidates from initial search rounds against refined candidates from Dig Deeper.
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-text transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Candidate Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Candidate A Selector */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-text flex items-center justify-between">
              <span>Candidate A (Baseline / Seed)</span>
              {candA && (
                <Badge variant={candA.matches_targets ? 'success' : 'neutral'} className="text-[10px]">
                  Round {candA.round ?? 1}
                </Badge>
              )}
            </label>
            <select
              value={selectedIdA}
              onChange={(e) => setSelectedIdA(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs font-mono text-text focus:outline-none focus:ring-1 focus:ring-accent"
            >
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  Rank #{c.rank} (Round {c.round ?? 1}) — Error: {c.match_error_pct.toFixed(1)}% {c.matches_targets ? '✓' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Candidate B Selector */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-text flex items-center justify-between">
              <span>Candidate B (Refined)</span>
              {candB && (
                <Badge variant={candB.matches_targets ? 'success' : 'neutral'} className="text-[10px]">
                  Round {candB.round ?? 1}
                </Badge>
              )}
            </label>
            <select
              value={selectedIdB}
              onChange={(e) => setSelectedIdB(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs font-mono text-text focus:outline-none focus:ring-1 focus:ring-accent"
            >
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  Rank #{c.rank} (Round {c.round ?? 1}) — Error: {c.match_error_pct.toFixed(1)}% {c.matches_targets ? '✓' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Side-by-Side Comparison Cards */}
        {candA && candB && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <CandidateCompareCard candidate={candA} label="Design A" />
            <CandidateCompareCard candidate={candB} label="Design B" />
          </div>
        )}

        {/* Error Reduction Delta Callout */}
        {candA && candB && (
          <div className="rounded-xl bg-surface-2 p-4 border border-line flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-medium text-text">Refinement Error Delta</span>
              <p className="text-[11px] text-muted">
                Difference in verified prediction error between the two selected candidates.
              </p>
            </div>
            <div className="text-right font-mono">
              {candB.match_error_pct < candA.match_error_pct ? (
                <span className="text-sm font-semibold text-success flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  -{(candA.match_error_pct - candB.match_error_pct).toFixed(1)}% Error Reduction
                </span>
              ) : candB.match_error_pct === candA.match_error_pct ? (
                <span className="text-xs text-muted">Identical Error</span>
              ) : (
                <span className="text-xs text-muted">
                  +{(candB.match_error_pct - candA.match_error_pct).toFixed(1)}%
                </span>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close Comparison
          </Button>
        </div>
      </div>
    </div>
  )
}

function CandidateCompareCard({
  candidate,
  label,
}: {
  candidate: Candidate
  label: string
}) {
  return (
    <Card className="rounded-xl border border-line bg-surface p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-mono text-muted">{label}</span>
          <h4 className="text-sm font-semibold text-text">Rank #{candidate.rank}</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant="accent" className="text-[10px]">
            Round {candidate.round ?? 1}
          </Badge>
          {candidate.matches_targets ? (
            <Badge variant="success" className="text-[10px]">
              Matches Targets
            </Badge>
          ) : (
            <Badge variant="neutral" className="text-[10px]">
              Off Target
            </Badge>
          )}
        </div>
      </div>

      {/* 3D Preview */}
      <div className="h-44 w-full overflow-hidden rounded-lg bg-surface-2 relative border border-line">
        <Suspense fallback={<Skeleton className="h-full w-full" />}>
          <LatticeViewer
            lattice={candidate.lattice}
            variant="full"
            tiles={2}
          />
        </Suspense>
      </div>

      {/* Metrics Table */}
      <div className="space-y-1.5 text-xs">
        <div className="flex justify-between py-1 border-b border-line/60">
          <span className="text-muted">Match Error:</span>
          <span className="font-mono font-semibold text-accent">
            {candidate.match_error_pct.toFixed(2)}%
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-line/60">
          <span className="text-muted">Mass:</span>
          <span className="font-mono text-text">{candidate.mass_g.toFixed(1)} g</span>
        </div>
        <div className="flex justify-between py-1 border-b border-line/60">
          <span className="text-muted">Relative Density:</span>
          <span className="font-mono text-text">
            {(candidate.rel_density * 100).toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-line/60">
          <span className="text-muted">Verified Stiffness (X, Y, Z):</span>
          <span className="font-mono text-text">
            {candidate.verified.stiffness_gpa.x.toFixed(1)},{' '}
            {candidate.verified.stiffness_gpa.y.toFixed(1)},{' '}
            {candidate.verified.stiffness_gpa.z.toFixed(1)} GPa
          </span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-muted">Strut Thickness:</span>
          <span className="font-mono text-text">
            {(candidate.lattice.strut_radius_mm * 2).toFixed(2)} mm
          </span>
        </div>
      </div>
    </Card>
  )
}
