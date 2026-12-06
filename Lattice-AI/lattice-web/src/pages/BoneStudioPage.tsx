import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getAnatomicalBones, validateStudioImplant } from '@/api/endpoints'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  BoneSelector,
  ImplantConfigurator,
  BoneImplantViewer3D,
  ImplantDesignSummary,
} from '@/features/bone-implant'
import type { AnatomicalBone, ImplantStudioConfig, StudioValidationResponse } from '@/api/types'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'

const DEFAULT_BONES_FALLBACK: AnatomicalBone[] = [
  {
    id: 'femur',
    name: 'Femur (Thigh Bone)',
    category: 'Long Bone',
    sides: ['left', 'right'],
    regions: ['Proximal (Head/Neck)', 'Diaphysis (Shaft)', 'Distal (Condyles)'],
    length_mm: 440.0,
    diameter_mm: 28.0,
    cortical_modulus_gpa: 17.5,
    cancellous_modulus_gpa: 1.2,
    compatible_implants: ['hip_stem', 'intramedullary_nail'],
    description: 'Primary weight-bearing long bone.',
  },
  {
    id: 'tibia',
    name: 'Tibia (Shin Bone)',
    category: 'Long Bone',
    sides: ['left', 'right'],
    regions: ['Proximal (Plateau)', 'Diaphysis', 'Distal (Pilon)'],
    length_mm: 370.0,
    diameter_mm: 24.0,
    cortical_modulus_gpa: 18.2,
    cancellous_modulus_gpa: 1.5,
    compatible_implants: ['tibial_tray', 'intramedullary_nail'],
    description: 'Major lower leg weight-bearing bone.',
  },
  {
    id: 'humerus',
    name: 'Humerus (Upper Arm)',
    category: 'Long Bone',
    sides: ['left', 'right'],
    regions: ['Proximal (Head)', 'Diaphysis', 'Distal'],
    length_mm: 310.0,
    diameter_mm: 20.0,
    cortical_modulus_gpa: 16.0,
    cancellous_modulus_gpa: 0.9,
    compatible_implants: ['humeral_stem'],
    description: 'Upper arm bone subject to torsional loads.',
  },
  {
    id: 'spine',
    name: 'Lumbar Spine (L4-L5)',
    category: 'Spinal Column',
    sides: ['central'],
    regions: ['Intervertebral Body', 'Endplate Contact'],
    length_mm: 34.0,
    diameter_mm: 42.0,
    cortical_modulus_gpa: 12.0,
    cancellous_modulus_gpa: 0.4,
    compatible_implants: ['interbody_cage'],
    description: 'Spinal interbody fusion cage.',
  },
  {
    id: 'pelvis',
    name: 'Pelvis / Acetabulum',
    category: 'Irregular Bone',
    sides: ['left', 'right'],
    regions: ['Acetabular Cup', 'Superior Dome'],
    length_mm: 120.0,
    diameter_mm: 54.0,
    cortical_modulus_gpa: 14.5,
    cancellous_modulus_gpa: 1.1,
    compatible_implants: ['acetabular_shell'],
    description: 'Acetabular hip socket reconstruction cup.',
  },
]

export default function BoneStudioPage() {
  useEffect(() => {
    document.title = 'Bone Implant Studio · Lattice Designer'
  }, [])

  const { data: bonesData, isLoading: isBonesLoading } = useQuery({
    queryKey: ['anatomical-bones'],
    queryFn: getAnatomicalBones,
    staleTime: Infinity,
  })

  const bones = (bonesData && bonesData.length > 0) ? bonesData : DEFAULT_BONES_FALLBACK

  const [selectedBone, setSelectedBone] = useState<AnatomicalBone>(bones[0])
  const [selectedSide, setSelectedSide] = useState<string>('right')
  const [selectedRegion, setSelectedRegion] = useState<string>(bones[0]?.regions[0] || 'Proximal')

  const [config, setConfig] = useState<ImplantStudioConfig>({
    bone_id: bones[0].id,
    side: 'right',
    region: bones[0].regions[0],
    implant_type: 'lattice',
    lattice_type: 'BCC',
    porosity: 0.65,
    dimensions_mm: {
      length: 120.0,
      diameter: 16.0,
      wall_thickness: 2.0,
    },
    material: 'ti64',
    gradient: true,
  })

  const [validation, setValidation] = useState<StudioValidationResponse | null>(null)
  const [isValidating, setIsValidating] = useState(false)

  // Sync bone selection
  const handleSelectBone = (bone: AnatomicalBone) => {
    setSelectedBone(bone)
    const newSide = bone.sides[0] || 'central'
    const newRegion = bone.regions[0] || 'Central'
    setSelectedSide(newSide)
    setSelectedRegion(newRegion)

    setConfig((prev) => ({
      ...prev,
      bone_id: bone.id,
      side: newSide,
      region: newRegion,
    }))
  }

  const handleSelectSide = (side: string) => {
    setSelectedSide(side)
    setConfig((prev) => ({ ...prev, side }))
  }

  const handleSelectRegion = (region: string) => {
    setSelectedRegion(region)
    setConfig((prev) => ({ ...prev, region }))
  }

  // Validate configuration against bone stiffness
  useEffect(() => {
    let active = true
    setIsValidating(true)

    validateStudioImplant(config)
      .then((res) => {
        if (active) setValidation(res)
      })
      .catch((err) => {
        console.warn('Implant validation error:', err)
      })
      .finally(() => {
        if (active) setIsValidating(false)
      })

    return () => {
      active = false
    }
  }, [config])

  if (isBonesLoading && !bonesData) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <p className="text-accent font-mono text-[11px] font-medium tracking-[0.18em] uppercase">
            Orthopaedic lattice engineering
          </p>
          <Badge variant="accent" className="text-[10px]">
            Interactive 3D Studio
          </Badge>
        </div>
        <PageHeader
          title="Bone Implant Studio"
          description="Interactive anatomical implant positioning, porous lattice unit-cell configuration, and stress-shielding analysis."
        />
      </div>

      {/* Main Studio Grid: Controls on left, 3D Viewport on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Configuration Panels */}
        <div className="lg:col-span-6 space-y-6">
          <BoneSelector
            bones={bones}
            selectedBone={selectedBone}
            selectedSide={selectedSide}
            selectedRegion={selectedRegion}
            onSelectBone={handleSelectBone}
            onSelectSide={handleSelectSide}
            onSelectRegion={handleSelectRegion}
          />

          <ImplantConfigurator
            config={config}
            onChange={setConfig}
            validation={validation}
            isValidating={isValidating}
          />
        </div>

        {/* Right Column: 3D Viewport & Scene Controls */}
        <div className="lg:col-span-6 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-text uppercase tracking-wider mb-1">
              3. 3D Anatomical Scene
            </h3>
            <p className="text-xs text-muted">
              Rotate, zoom, and toggle between X-Ray canal view, combined anatomy, and isolated lattice.
            </p>
          </div>

          <BoneImplantViewer3D
            bone={selectedBone}
            side={selectedSide}
            region={selectedRegion}
            config={config}
          />
        </div>
      </div>

      {/* Bottom Section: Design Summary & Export */}
      <div className="pt-2">
        <ImplantDesignSummary
          bone={selectedBone}
          side={selectedSide}
          region={selectedRegion}
          config={config}
          validation={validation}
        />
      </div>
    </div>
  )
}

