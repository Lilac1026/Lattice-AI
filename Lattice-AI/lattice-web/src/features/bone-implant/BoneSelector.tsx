import { Card } from '@/components/ui/card'
import type { AnatomicalBone } from '@/api/types'
import { Bone, Check } from 'lucide-react'

interface BoneSelectorProps {
  bones: AnatomicalBone[]
  selectedBone: AnatomicalBone
  selectedSide: string
  selectedRegion: string
  onSelectBone: (bone: AnatomicalBone) => void
  onSelectSide: (side: string) => void
  onSelectRegion: (region: string) => void
}

export function BoneSelector({
  bones,
  selectedBone,
  selectedSide,
  selectedRegion,
  onSelectBone,
  onSelectSide,
  onSelectRegion,
}: BoneSelectorProps) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xs font-semibold text-text uppercase tracking-wider">
          1. Select Anatomical Bone Model
        </h3>
        <p className="text-xs text-muted">
          Choose the anatomical site for implant sizing and stiffness matching.
        </p>
      </div>

      {/* Bones Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {bones.map((b) => {
          const isSelected = b.id === selectedBone.id
          return (
            <Card
              key={b.id}
              onClick={() => onSelectBone(b)}
              className={`cursor-pointer rounded-xl p-3 border transition-all text-center flex flex-col items-center justify-between gap-2 ${
                isSelected
                  ? 'border-accent bg-accent/10 shadow-sm ring-1 ring-accent'
                  : 'border-line bg-surface hover:bg-surface-2'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-2 text-accent">
                <Bone className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-semibold text-text block">{b.name.split(' ')[0]}</span>
                <span className="text-[10px] text-muted block">{b.category}</span>
              </div>
              {isSelected ? (
                <span className="inline-flex items-center gap-0.5 text-[10px] text-accent font-medium">
                  <Check className="h-3 w-3" /> Selected
                </span>
              ) : (
                <span className="text-[10px] text-muted font-mono">{b.length_mm} mm</span>
              )}
            </Card>
          )
        })}
      </div>

      {/* Lateral Side & Region Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {/* Side selector */}
        {selectedBone.sides.length > 1 && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text">Anatomical Lateral Side</label>
            <div className="flex gap-2">
              {selectedBone.sides.map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => onSelectSide(side)}
                  className={`flex-1 rounded-lg py-1.5 px-3 text-xs font-medium border capitalize transition-colors cursor-pointer ${
                    selectedSide === side
                      ? 'border-accent bg-accent/15 text-accent font-semibold'
                      : 'border-line bg-surface-2 text-muted hover:text-text'
                  }`}
                >
                  {side} Side
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Region selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-text">Implant Site / Region</label>
          <div className="flex flex-wrap gap-1.5">
            {selectedBone.regions.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => onSelectRegion(reg)}
                className={`rounded-lg py-1 px-2.5 text-xs border transition-colors cursor-pointer ${
                  selectedRegion === reg
                    ? 'border-accent bg-accent/15 text-accent font-medium'
                    : 'border-line bg-surface-2 text-muted hover:text-text'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
