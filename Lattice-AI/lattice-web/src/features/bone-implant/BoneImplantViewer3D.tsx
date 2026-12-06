import { useRef, useState, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Center } from '@react-three/drei'
import * as THREE from 'three'
import type { AnatomicalBone, ImplantStudioConfig } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RotateCcw, AlertTriangle, Compass } from 'lucide-react'

interface BoneImplantViewer3DProps {
  bone: AnatomicalBone
  side: string
  region?: string
  config: ImplantStudioConfig
}

type ViewMode = 'combined' | 'xray' | 'implant' | 'wireframe'

/**
 * Procedural Anatomical Bone 3D Mesh
 */
function BoneMesh({
  boneId,
  viewMode,
}: {
  boneId: string
  viewMode: ViewMode
}) {
  const isXRay = viewMode === 'xray'
  const isWireframe = viewMode === 'wireframe'

  const boneMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(isXRay ? '#cbd5e1' : '#ede8db'),
      roughness: 0.5,
      metalness: 0.05,
      transparent: isXRay,
      opacity: isXRay ? 0.28 : 1.0,
      wireframe: isWireframe,
      side: THREE.DoubleSide,
      depthWrite: !isXRay,
    })
  }, [isXRay, isWireframe])

  if (viewMode === 'implant') {
    return null
  }

  if (boneId === 'spine') {
    // Vertebral body model
    return (
      <group position={[0, 0, 0]}>
        {/* Centrum cylinder */}
        <mesh material={boneMaterial} castShadow receiveShadow>
          <cylinderGeometry args={[2.2, 2.2, 1.8, 32]} />
        </mesh>
        {/* Upper endplate */}
        <mesh position={[0, 0.95, 0]} material={boneMaterial}>
          <cylinderGeometry args={[2.3, 2.2, 0.15, 32]} />
        </mesh>
        {/* Lower endplate */}
        <mesh position={[0, -0.95, 0]} material={boneMaterial}>
          <cylinderGeometry args={[2.2, 2.3, 0.15, 32]} />
        </mesh>
        {/* Spinous process posterior wing */}
        <mesh position={[0, 0, -2.2]} rotation={[0.4, 0, 0]} material={boneMaterial}>
          <boxGeometry args={[0.7, 0.8, 2.2]} />
        </mesh>
      </group>
    )
  }

  if (boneId === 'pelvis') {
    // Acetabular cup region
    return (
      <group position={[0, 0, 0]}>
        {/* Acetabular dome */}
        <mesh material={boneMaterial}>
          <sphereGeometry args={[2.8, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        </mesh>
        {/* Rim wall */}
        <mesh position={[0, -0.2, 0]} material={boneMaterial}>
          <cylinderGeometry args={[2.85, 2.8, 0.4, 32, 1, true]} />
        </mesh>
      </group>
    )
  }

  // Long bone (Femur, Tibia, Humerus)
  const isFemur = boneId === 'femur'
  const isTibia = boneId === 'tibia'
  const shaftHeight = isFemur ? 7.2 : isTibia ? 6.5 : 5.8
  const shaftRadius = isFemur ? 0.9 : 0.8

  return (
    <group position={[0, 0, 0]}>
      {/* Central Diaphyseal Shaft with cortical canal hole */}
      <mesh position={[0, 0, 0]} material={boneMaterial} castShadow receiveShadow>
        <cylinderGeometry args={[shaftRadius * 0.95, shaftRadius * 1.05, shaftHeight, 32]} />
      </mesh>

      {/* Proximal Epiphysis / Head */}
      <group position={[0, shaftHeight / 2, 0]}>
        <mesh position={[0, 0.5, 0]} material={boneMaterial} castShadow>
          <sphereGeometry args={[shaftRadius * 1.6, 32, 16]} />
        </mesh>
        {isFemur && (
          // Femoral neck and head angled off-axis
          <mesh position={[-0.9, 0.8, 0]} rotation={[0, 0, 0.6]} material={boneMaterial}>
            <sphereGeometry args={[shaftRadius * 1.3, 32, 16]} />
          </mesh>
        )}
      </group>

      {/* Distal Condyles */}
      <group position={[0, -shaftHeight / 2, 0]}>
        <mesh position={[-0.6, -0.4, 0]} material={boneMaterial} castShadow>
          <sphereGeometry args={[shaftRadius * 1.25, 24, 16]} />
        </mesh>
        <mesh position={[0.6, -0.4, 0]} material={boneMaterial} castShadow>
          <sphereGeometry args={[shaftRadius * 1.25, 24, 16]} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * 3D Implant Mesh (Porous Lattice or Solid Titanium)
 */
function ImplantMesh({
  config,
  boneId,
  viewMode,
}: {
  config: ImplantStudioConfig
  boneId: string
  viewMode: ViewMode
}) {
  const isLattice = config.implant_type === 'lattice'
  const isWireframe = viewMode === 'wireframe'

  const implantLength = Math.max(2.5, Math.min(5.5, config.dimensions_mm.length / 25))
  const implantRadius = Math.max(0.35, Math.min(0.75, config.dimensions_mm.diameter / 25))

  // Color & material based on titanium alloy & porosity
  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(isLattice ? '#22d3ee' : '#94a3b8'),
      roughness: isLattice ? 0.35 : 0.2,
      metalness: 0.85,
      wireframe: isWireframe,
      transparent: isLattice,
      opacity: isLattice ? 0.88 : 1.0,
    })
  }, [isLattice, isWireframe])

  // Strut lattice accent wire cage to visualize internal cellular struts
  const strutMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color('#0891b2'),
      wireframe: true,
      transparent: true,
      opacity: 0.6,
    })
  }, [])

  if (boneId === 'spine') {
    // Interbody spinal cage placed in disk space
    return (
      <group position={[0, 0, 0.4]}>
        <mesh material={material} castShadow>
          <boxGeometry args={[1.8, 1.2, 1.4]} />
        </mesh>
        {isLattice && (
          <mesh material={strutMaterial} scale={[1.02, 1.02, 1.02]}>
            <boxGeometry args={[1.8, 1.2, 1.4]} />
          </mesh>
        )}
      </group>
    )
  }

  if (boneId === 'pelvis') {
    // Acetabular hemisphere cup implant
    return (
      <group position={[0, 0.3, 0]}>
        <mesh material={material} castShadow>
          <sphereGeometry args={[2.5, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        </mesh>
      </group>
    )
  }

  // Intramedullary stem placed inside canal
  return (
    <group position={[0, 0.4, 0]}>
      {/* Implant Stem Core */}
      <mesh material={material} castShadow>
        <cylinderGeometry args={[implantRadius * 0.85, implantRadius * 1.1, implantLength, 24]} />
      </mesh>

      {/* Porous Lattice Sleeve Overlay */}
      {isLattice && (
        <mesh material={strutMaterial} scale={[1.05, 1.01, 1.05]}>
          <cylinderGeometry
            args={[implantRadius * 0.9, implantRadius * 1.15, implantLength * 0.9, 16, 8, true]}
          />
        </mesh>
      )}

      {/* Proximal Collar / Neck connector */}
      <mesh position={[0, implantLength / 2 + 0.3, 0]} material={material}>
        <cylinderGeometry args={[implantRadius * 1.3, implantRadius * 0.9, 0.6, 24]} />
      </mesh>
    </group>
  )
}

/**
 * Main Interactive 3D Viewport
 */
export function BoneImplantViewer3D({
  bone,
  side,
  config,
}: BoneImplantViewer3DProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('xray')
  const [autoRotate, setAutoRotate] = useState(false)
  const controlsRef = useRef<any>(null)

  const handleResetCamera = () => {
    if (controlsRef.current) {
      controlsRef.current.reset()
    }
  }

  return (
    <div className="relative flex flex-col h-[520px] w-full rounded-2xl border border-line bg-surface overflow-hidden shadow-sm">
      {/* Viewport Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
        {/* Left tags */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <Badge variant="accent" className="font-mono text-[11px] shadow-sm">
            {bone.name} ({side})
          </Badge>
          <Badge variant="neutral" className="text-[11px] shadow-sm hidden sm:inline-flex">
            {config.implant_type === 'lattice' ? `${config.lattice_type} Lattice` : 'Solid Ti64'}
          </Badge>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 rounded-xl bg-surface/90 backdrop-blur-md p-1 border border-line shadow-sm pointer-events-auto">
          {(
            [
              { id: 'xray', label: 'X-Ray (Canal)' },
              { id: 'combined', label: 'Combined' },
              { id: 'implant', label: 'Implant Only' },
              { id: 'wireframe', label: 'Wireframe' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                viewMode === m.id
                  ? 'bg-accent text-accent-fg font-semibold shadow-xs'
                  : 'text-muted hover:text-text'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3D WebGL Canvas */}
      <div className="flex-1 w-full h-full bg-radial from-surface-2/80 to-surface">
        <Canvas
          shadows
          camera={{ position: [5, 4, 8], fov: 42 }}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        >
          <ambientLight intensity={0.7} />
          <directionalLight position={[10, 15, 10]} intensity={1.2} castShadow />
          <directionalLight position={[-10, -5, -10]} intensity={0.4} />

          <Center>
            <group rotation={[0, 0, 0]}>
              <BoneMesh boneId={bone.id} viewMode={viewMode} />
              <ImplantMesh config={config} boneId={bone.id} viewMode={viewMode} />
            </group>
          </Center>

          {/* Grid floor */}
          <gridHelper args={[20, 20, '#38bdf8', '#e2e8f0']} position={[0, -4.5, 0]} />

          <OrbitControls
            ref={controlsRef}
            autoRotate={autoRotate}
            autoRotateSpeed={1.5}
            enableDamping
            dampingFactor={0.05}
            minDistance={3}
            maxDistance={25}
          />
        </Canvas>
      </div>

      {/* Bottom Controls & Legal Disclaimer */}
      <div className="border-t border-line bg-surface-2/80 backdrop-blur-sm px-4 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
        {/* Clinical Disclaimer */}
        <div className="flex items-center gap-1.5 text-muted text-[11px]">
          <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" />
          <span>
            <strong>Design Visualization Prototype:</strong> Synthetic anatomy; not intended for surgical planning or clinical diagnostics.
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAutoRotate(!autoRotate)}
            className="text-xs h-7 gap-1"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>{autoRotate ? 'Stop Rotation' : 'Auto-Rotate'}</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleResetCamera}
            className="text-xs h-7 gap-1"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset View</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
