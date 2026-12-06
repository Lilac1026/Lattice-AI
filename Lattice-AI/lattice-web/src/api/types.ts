/**
 * Lattice Designer API types.
 * This file can later be replaced by openapi-typescript output from FastAPI's openapi.json.
 * Do NOT install openapi-typescript now.
 */

export type Axis = 'x' | 'y' | 'z'
export type PerAxis<T> = Record<Axis, T>
export type AxisTargets = PerAxis<number | null>
export type TargetMode = 'about' | 'at_least' | 'at_most'
export type JobStatus = 'queued' | 'running' | 'done' | 'failed' | 'cancelled'
export type JobStage = 'search' | 'repair' | 'verify' | 'rank'
export type FailureMode = 'yield' | 'buckling'
export type ReachLevel = 'covered' | 'extended' | 'outside' | 'infeasible'

export interface Material {
  id: string
  name: string
  E_gpa: number
  yield_mpa: number
  density_g_cm3: number
}

export interface HealthResponse {
  status: string
  model_loaded: boolean
  gpu: boolean
}

type StrengthTarget =
  | { strength_mpa: AxisTargets; yield_strength_mpa?: never }
  | { yield_strength_mpa: AxisTargets; strength_mpa?: never }

type WeightTarget =
  { max_mass_g: number; rel_density?: never } | { rel_density: number; max_mass_g?: never }

export interface DesignRequest {
  material: string
  part: { size_mm: [number, number, number]; cell_mm: number }
  target: { stiffness_gpa: AxisTargets } & StrengthTarget & WeightTarget
  modes: { stiffness: TargetMode; strength: TargetMode; weight: TargetMode }
  tolerance_pct: number
  n_results: number
  force?: boolean
}

export interface CreateDesignResponse {
  job_id: string
}

export interface ReachResponse {
  level: ReachLevel
  distance_pct: number
  density: number
  requested: { stiffness_gpa: (number | null)[] | null; strength_mpa: (number | null)[] | null }
  nearest: { stiffness_gpa: number[]; strength_mpa: number[]; lattice_id: number }
  bounds: { stiffness_sum_max_gpa: number; strength_max_mpa: number }
  message: string
}

export interface Properties {
  stiffness_gpa: PerAxis<number>
  yield_strength_mpa: PerAxis<number>
  buckling_strength_mpa: PerAxis<number>
  strength_mpa: PerAxis<number>
  governing_failure?: PerAxis<FailureMode>
}

export interface Lattice {
  format: 'octant27'
  nodes: number[][]
  edges: number[][]
  cell_size_mm: number
  strut_radius_mm: number
}

export interface Candidate {
  id: string
  rank: number
  match_error_pct: number
  matches_targets: boolean
  rel_density: number
  mass_g: number
  lattice: Lattice
  predicted: Properties
  verified: Properties
  round?: number
  refined_from_parent?: string
}

export interface RoundInfo {
  round: number
  k: number
  best_error_pct: number
  matched: boolean
  n_candidates: number
  round_seconds: number
  elapsed_seconds: number
  improved?: boolean
  improvement_delta_pct?: number
  total_candidates?: number
}

export interface Job {
  job_id: string
  status: JobStatus
  stage?: JobStage
  round?: number
  k?: number
  progress: number
  message: string
  rounds?: RoundInfo[]
  infeasible?: boolean
  warnings?: string[]
  reach?: { level: ReachLevel; distance_pct: number }
  candidates: Candidate[]
  queue_position?: number
  request?: DesignRequest
  parent_job_id?: string
  is_dig_deeper?: boolean
  total_explored?: number
  best_error_overall_pct?: number
  lineage?: string[]
}

export interface JobEvent {
  stage?: JobStage
  progress: number
  message: string
}

export interface ApiErrorBody {
  error: { code: string; message: string }
}

// ---------------------------------------------------------------------------
// Dig Deeper Types
// ---------------------------------------------------------------------------

export interface DigDeeperRequest {
  n_candidates: number
  n_rounds: number
  tolerance_pct?: number
  exploration_intensity?: number
}

export interface DigDeeperResponse {
  job_id: string
  status: string
  parent_job_id: string
  round_number: number
  message: string
}

export interface JobHistoryResponse {
  job_id: string
  root_job_id: string
  rounds: RoundInfo[]
  total_explored: number
  best_overall_error_pct: number
  lineage: string[]
}

// ---------------------------------------------------------------------------
// AI Agent Types
// ---------------------------------------------------------------------------

export interface AgentChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface AgentChatRequest {
  messages: AgentChatMessage[]
  context?: Record<string, unknown>
}

export interface AgentChatResponse {
  reply: string
  model: string
  provider: string
}

export interface AgentStatusResponse {
  configured: boolean
  provider: string
  model: string
  setup_instructions: string
}

// ---------------------------------------------------------------------------
// Bone Implant Studio Types
// ---------------------------------------------------------------------------

export interface AnatomicalBone {
  id: string
  name: string
  category: string
  sides: string[]
  regions: string[]
  length_mm: number
  diameter_mm: number
  cortical_modulus_gpa: number
  cancellous_modulus_gpa: number
  compatible_implants: string[]
  description: string
}

export interface ImplantStudioConfig {
  bone_id: string
  side: string
  region: string
  implant_type: 'lattice' | 'solid'
  lattice_type: 'BCC' | 'Octet' | 'Kelvin'
  porosity: number
  dimensions_mm: {
    length: number
    diameter: number
    wall_thickness: number
  }
  material: string
  gradient: boolean
}

export interface StudioValidationResponse {
  bone_name: string
  implant_stiffness_gpa: number
  target_bone_stiffness_gpa: number
  stiffness_ratio: number
  stress_shielding_risk: string
  estimated_mass_g: number
  relative_density: number
  pore_size_microns: number
  recommendation: string
  is_biocompatible_material: boolean
}
