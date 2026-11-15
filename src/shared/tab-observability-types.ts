/**
 * Tab Observability, APIs & Security Hub Types
 * Models live endpoints, cURL generation, cookies/storage, and 4-factor risk analysis.
 */

export type TabObservabilityScope = 'tab' | 'project'

export type ApiMethodCategory = 'ALL' | 'READ' | 'WRITE' | 'UPDATE' | 'DELETE' | 'POLLING'

export interface ApiEndpointSpec {
  id: string
  name: string
  category: 'READ' | 'WRITE' | 'UPDATE' | 'DELETE' | 'POLLING'
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  url: string
  description: string
  agentUsage: string
  headers: Record<string, string>
  sampleBody?: string
  callCount?: number
  lastCalledAt?: number
}

export interface TabCookieRecord {
  name: string
  value: string
  domain?: string
  path?: string
  secure: boolean
  httpOnly: boolean
  session?: boolean
  expirationDate?: number
  accessCount?: number
  lastAccessed?: number
}

export interface TabStorageItem {
  key: string
  value: string
  type: 'cookie' | 'localStorage' | 'sessionStorage'
  accessCount?: number
  secure?: boolean
  httpOnly?: boolean
  domain?: string
}

export interface RiskFactorItem {
  name: string
  status: 'safe' | 'caution' | 'danger'
  value: string
  detail: string
}

export interface TabRiskRadarMetrics {
  totalCalls: number
  pollingCalls: number
  agentWriteCalls: number
  userReadCalls: number
  averagePollingIntervalSec: number
  writesPerMinute: number
  rateLimitHits: number
  riskLevel: 'safe' | 'caution' | 'danger'
  riskScore: number // 0 - 100
  riskFactors: RiskFactorItem[]
}

export interface LiveApiExecuteRequest {
  url: string
  method?: string
  headers?: Record<string, string>
  body?: string
}

export interface LiveApiExecuteResult {
  ok: boolean
  statusCode: number
  durationMs: number
  responseHeaders?: Record<string, string>
  bodyPreview: string
  error?: string
}
