import type {
  Candidate,
  CreateDesignResponse,
  DesignRequest,
  HealthResponse,
  Job,
  Material,
  ReachResponse,
  DigDeeperRequest,
  DigDeeperResponse,
  JobHistoryResponse,
  AgentChatRequest,
  AgentChatResponse,
  AgentStatusResponse,
  AnatomicalBone,
  ImplantStudioConfig,
  StudioValidationResponse,
} from '@/api/types'
import { apiClient } from '@/api/client'
import {
  candidateSchema,
  createDesignResponseSchema,
  healthSchema,
  jobSchema,
  materialsListSchema,
  reachResponseSchema,
  parseResponse,
} from '@/api/schemas'

export async function getHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get('/api/health')
  return parseResponse(healthSchema, data, 'GET /api/health')
}

export async function getMaterials(): Promise<Material[]> {
  const { data } = await apiClient.get('/api/materials')
  return parseResponse(materialsListSchema, data, 'GET /api/materials')
}

// extractLimits handles whatever comes back
export async function getLimits(material: string): Promise<unknown> {
  const { data } = await apiClient.get(`/api/limits`, { params: { material } })
  return data
}

export async function checkReach(request: DesignRequest): Promise<ReachResponse> {
  const { data } = await apiClient.post('/api/reach', request)
  return parseResponse(reachResponseSchema, data, 'POST /api/reach') as unknown as ReachResponse
}

export async function createDesign(request: DesignRequest): Promise<CreateDesignResponse> {
  const { data } = await apiClient.post('/api/designs', request)
  return parseResponse(createDesignResponseSchema, data, 'POST /api/designs')
}

export async function getJob(jobId: string): Promise<Job> {
  const { data } = await apiClient.get(`/api/jobs/${jobId}`)
  return parseResponse(jobSchema, data, `GET /api/jobs/${jobId}`) as unknown as Job
}

export async function getDesign(designId: string): Promise<Candidate> {
  const { data } = await apiClient.get(`/api/designs/${designId}`)
  return parseResponse(candidateSchema, data, `GET /api/designs/${designId}`) as unknown as Candidate
}

export interface CancelResponse {
  job_id: string
  status: string
  message?: string | null
}

/** Stop a job: a queued one at once, a running one after its current search round. Idempotent. */
export async function cancelJob(jobId: string): Promise<CancelResponse> {
  const { data } = await apiClient.post(`/api/jobs/${jobId}/cancel`)
  return data as CancelResponse
}

// ---------------------------------------------------------------------------
// Feature 1: Dig Deeper Endpoints
// ---------------------------------------------------------------------------

export async function postDigDeeper(
  jobId: string,
  payload: DigDeeperRequest,
): Promise<DigDeeperResponse> {
  const { data } = await apiClient.post(`/api/jobs/${jobId}/dig-deeper`, payload)
  return data as DigDeeperResponse
}

export async function getJobHistory(jobId: string): Promise<JobHistoryResponse> {
  const { data } = await apiClient.get(`/api/jobs/${jobId}/history`)
  return data as JobHistoryResponse
}

// ---------------------------------------------------------------------------
// Feature 2: AI Agent Endpoints
// ---------------------------------------------------------------------------

export async function getAgentStatus(): Promise<AgentStatusResponse> {
  const { data } = await apiClient.get('/api/agent/status')
  return data as AgentStatusResponse
}

export async function postAgentChat(payload: AgentChatRequest): Promise<AgentChatResponse> {
  const { data } = await apiClient.post('/api/agent/chat', payload)
  return data as AgentChatResponse
}

// ---------------------------------------------------------------------------
// Feature 3: Bone Implant Studio Endpoints
// ---------------------------------------------------------------------------

export async function getAnatomicalBones(): Promise<AnatomicalBone[]> {
  const { data } = await apiClient.get('/api/implants/studio/bones')
  return data as AnatomicalBone[]
}

export async function validateStudioImplant(
  config: ImplantStudioConfig,
): Promise<StudioValidationResponse> {
  const { data } = await apiClient.post('/api/implants/studio/validate', config)
  return data as StudioValidationResponse
}
