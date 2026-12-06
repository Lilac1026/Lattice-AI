import type { ImplantStudioConfig, StudioValidationResponse } from '@/api/types'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface ImplantConfiguratorProps {
  config: ImplantStudioConfig
  onChange: (updated: ImplantStudioConfig) => void
  validation: StudioValidationResponse | null
  isValidating?: boolean
}

export function ImplantConfigurator({
  config,
  onChange,
  validation,
}: ImplantConfiguratorProps) {
  const update = (partial: Partial<ImplantStudioConfig>) => {
    onChange({ ...config, ...partial })
  }

  const updateDimensions = (field: string, val: number) => {
    onChange({
      ...config,
      dimensions_mm: {
        ...config.dimensions_mm,
        [field]: val,
      },
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xs font-semibold text-text uppercase tracking-wider">
          2. Implant Architecture & Geometry
        </h3>
        <p className="text-xs text-muted">
          Configure structural topology, dimensions, and porous cellular density.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Architecture & Lattice Type */}
        <Card className="p-4 rounded-xl border border-line bg-surface space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text">Implant Type</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => update({ implant_type: 'lattice' })}
                className={`py-1.5 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${config.implant_type === 'lattice'
                  ? 'border-accent bg-accent/15 text-accent font-semibold'
                  : 'border-line bg-surface-2 text-muted hover:text-text'
                  }`}
              >
                Porous Lattice
              </button>
              <button
                type="button"
                onClick={() => update({ implant_type: 'solid' })}
                className={`py-1.5 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${config.implant_type === 'solid'
                  ? 'border-accent bg-accent/15 text-accent font-semibold'
                  : 'border-line bg-surface-2 text-muted hover:text-text'
                  }`}
              >
                Solid Titanium
              </button>
            </div>
          </div>

          {/* Lattice Pattern (only if lattice) */}
          {config.implant_type === 'lattice' && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text">Unit Cell Topology</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['BCC', 'Octet', 'Kelvin'] as const).map((pattern) => (
                  <button
                    key={pattern}
                    type="button"
                    onClick={() => update({ lattice_type: pattern })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-medium border text-center transition-colors cursor-pointer ${config.lattice_type === pattern
                      ? 'border-accent bg-accent/15 text-accent font-semibold'
                      : 'border-line bg-surface-2 text-muted hover:text-text'
                      }`}
                  >
                    {pattern}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-muted">
                {config.lattice_type === 'BCC' && 'Bending-dominated cell for low stiffness compliance.'}
                {config.lattice_type === 'Octet' && 'Stretch-dominated truss with high compressive yield strength.'}
                {config.lattice_type === 'Kelvin' && 'Tetrakaidecahedral open foam cell for uniform osseointegration.'}
              </p>
            </div>
          )}

          {/* Porosity Slider */}
          {config.implant_type === 'lattice' && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-text">Porosity (Void Fraction)</span>
                <span className="font-mono text-accent font-semibold">
                  {(config.porosity * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0.30"
                max="0.85"
                step="0.05"
                value={config.porosity}
                onChange={(e) => update({ porosity: parseFloat(e.target.value) })}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-muted font-mono">
                <span>30% (Dense)</span>
                <span>65% (Trabecular)</span>
                <span>85% (Ultra-porous)</span>
              </div>
            </div>
          )}

          {/* Gradient shell toggle */}
          {config.implant_type === 'lattice' && (
            <label className="flex items-center gap-2 pt-1 text-xs text-text cursor-pointer">
              <input
                type="checkbox"
                checked={config.gradient}
                onChange={(e) => update({ gradient: e.target.checked })}
                className="rounded border-line text-accent focus:ring-accent"
              />
              <span>Functional Gradient (Dense load-bearing core + porous outer shell)</span>
            </label>
          )}
        </Card>

        {/* Physical Dimensions & Material */}
        <Card className="p-4 rounded-xl border border-line bg-surface space-y-3">
          <div className="space-y-2">
            <span className="text-xs font-medium text-text block">Physical Dimensions</span>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <span className="text-muted block text-[11px]">Stem Length (mm)</span>
                <input
                  type="number"
                  min="40"
                  max="300"
                  value={config.dimensions_mm.length}
                  onChange={(e) => updateDimensions('length', parseFloat(e.target.value) || 100)}
                  className="w-full rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 font-mono text-xs text-text"
                />
              </div>

              <div className="space-y-1">
                <span className="text-muted block text-[11px]">Diameter (mm)</span>
                <input
                  type="number"
                  min="6"
                  max="40"
                  value={config.dimensions_mm.diameter}
                  onChange={(e) => updateDimensions('diameter', parseFloat(e.target.value) || 16)}
                  className="w-full rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 font-mono text-xs text-text"
                />
              </div>
            </div>
          </div>

          {/* Material info (Verified Ti-6Al-4V) */}
          <div className="rounded-lg bg-surface-2 p-2.5 border border-line space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-text">Biocompatible Alloy</span>
              <Badge variant="accent" className="text-[10px]">Ti-6Al-4V ELI</Badge>
            </div>
            <div className="grid grid-cols-3 gap-1 pt-1 text-[11px] font-mono text-muted">
              <div>Solid E: <span className="text-text">114 GPa</span></div>
              <div>Yield: <span className="text-text">880 MPa</span></div>
              <div>Density: <span className="text-text">4.43 g/cm³</span></div>
            </div>
          </div>

          {/* Biomechanical Evaluation Pill */}
          {validation && (
            <div className="rounded-lg bg-surface-2 p-2.5 border border-line space-y-1 text-xs animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-muted">Effective Implant Stiffness:</span>
                <span className="font-mono font-semibold text-accent">
                  {validation.implant_stiffness_gpa.toFixed(1)} GPa
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Target Bone Modulus:</span>
                <span className="font-mono text-text">
                  {validation.target_bone_stiffness_gpa.toFixed(1)} GPa
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-line/60">
                <span className="text-muted">Stress Shielding Risk:</span>
                <span className={`text-[11px] font-medium ${validation.stress_shielding_risk.includes('OPTIMAL')
                  ? 'text-success'
                  : 'text-warning'
                  }`}>
                  {validation.stress_shielding_risk}
                </span>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
