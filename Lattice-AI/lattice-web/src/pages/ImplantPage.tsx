import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { ImplantBanner } from '@/features/implant/ImplantBanner'
import { UploadStep } from '@/features/implant/UploadStep'
import { ConfirmStep } from '@/features/implant/ConfirmStep'
import { useCreateImplant, useConfirmImplant } from '@/hooks/useImplant'
import type { CreateImplantResponse, ConfirmImplantRequest } from '@/api/implantTypes'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { Sparkles, ArrowRight } from 'lucide-react'

export default function ImplantPage() {
  const navigate = useNavigate()
  const createMutation = useCreateImplant()
  const [implantData, setImplantData] = useState<CreateImplantResponse | null>(null)

  const confirmMutation = useConfirmImplant(implantData?.implant_id ?? '')

  const handleUploaded = (file: File | Blob, material: string, description: string) => {
    createMutation.mutate(
      { file, material, description },
      {
        onSuccess: (data) => {
          setImplantData(data)
          toast.success('Mesh uploaded and parsed.')
        },
        onError: (err) => {
          toast.error(err.message || 'Failed to upload mesh')
        },
      },
    )
  }

  const handleConfirm = (req: ConfirmImplantRequest) => {
    if (!implantData) return
    confirmMutation.mutate(req, {
      onSuccess: () => {
        toast.success('Implant configuration confirmed.')
        navigate(`/implant/${implantData.implant_id}/zones`)
      },
      onError: (err) => {
        toast.error(err.message || 'Failed to confirm implant')
      },
    })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-xl border border-accent/30 bg-accent/10 p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <span className="font-semibold text-text flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Looking for the Interactive 3D Bone Implant Studio?
          </span>
          <p className="text-muted text-[11px]">
            Position parametric lattice implants inside anatomical bone models (Femur, Tibia, Spine) with real-time 3D visualization.
          </p>
        </div>
        <Link to="/implant/studio">
          <Button variant="primary" size="sm" className="gap-1.5 shrink-0 text-xs font-medium">
            <span>Open Bone Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      <PageHeader
        title="Implant stem designer (demo)"
        description="Turn a stem model and a short description into zones with lattice or solid sections, using solver-verified lattice cells."
      />

      <ImplantBanner />

      {!implantData ? (
        <UploadStep onUploaded={handleUploaded} isLoading={createMutation.isPending} />
      ) : (
        <ConfirmStep
          implantData={implantData}
          onConfirm={handleConfirm}
          isConfirming={confirmMutation.isPending}
        />
      )}
    </div>
  )
}

