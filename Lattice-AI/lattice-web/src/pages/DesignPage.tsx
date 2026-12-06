import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { DesignForm } from '@/features/design-form/DesignForm'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Bone, ArrowRight, Sparkles } from 'lucide-react'

export default function DesignPage() {
  useEffect(() => {
    document.title = 'Lattice Designer'
  }, [])

  return (
    <div className="space-y-6">
      {/* Featured Studio Callout Banner */}
      <div className="rounded-2xl border border-accent/40 bg-accent/10 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-fade-in">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-fg shadow-sm">
            <Bone className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-text text-sm">
                Bone Implant Studio & 3D Visualizer
              </span>
              <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-mono text-accent font-semibold">
                NEW 3D FEATURE
              </span>
            </div>
            <p className="text-xs text-muted leading-relaxed max-w-2xl">
              Select anatomical bones (Femur, Tibia, Spine, Humerus), configure porous unit-cell architectures (BCC, Octet, Kelvin), and position implants with real-time 3D visualization and stress-shielding analysis.
            </p>
          </div>
        </div>

        <Link to="/implant/studio" className="shrink-0">
          <Button variant="primary" size="sm" className="gap-2 text-xs font-semibold shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Launch Bone Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      <div>
        <p className="text-accent mb-2 font-mono text-[11px] font-medium tracking-[0.18em] uppercase">
          Inverse design · solver-verified
        </p>
        <PageHeader
          title="Design a lattice"
          description="Describe the part you need. We'll find lattices that hit it, and prove it with a physics solver."
        />
      </div>
      <DesignForm />
    </div>
  )
}
