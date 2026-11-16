// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { DashboardScheduleInterval } from './schedules'
import type { DashboardTeamWorkspace } from './sources'

export type AiProviderId = 'nvidia-nim'

/** Never contains the raw key — only a mask such as "••••abcd". */
export interface AiSettingsPublic {
  provider: AiProviderId
  /** Configured chat model, null when this scope does not override one. */
  model: string | null
  /** Configured embedding model, null when this scope does not override one. */
  embeddingModel: string | null
  /** Masked stored key ("••••abcd"); null when none is stored here. */
  apiKeyMask: string | null
  hasKey: boolean
  status: DashboardConfigStatus
  lastVerifiedAt: string | null
}

export interface ProjectAiSettingsPublic extends AiSettingsPublic {
  /** Legacy coarse switch. Field-level overrides are reflected in `sources`. */
  useGlobal: boolean
}

export type AiSettingsSource = 'project' | 'global' | 'default' | 'none'

/** What the insight engine / project chat will actually use. */
export interface EffectiveAiSettings {
  provider: AiProviderId
  /** Chat model. `model` is kept as a compatibility alias. */
  model: string
  chatModel: string
  embeddingModel: string
  modelSource: AiSettingsSource
  chatModelSource: AiSettingsSource
  embeddingModelSource: AiSettingsSource
  keySource: AiSettingsSource
  /** Masked key for the effective key, never the key itself. */
  apiKeyMask: string | null
}

export interface DashboardAiSettingsView {
  global: AiSettingsPublic
  /** null when the view was requested without a project. */
  project: ProjectAiSettingsPublic | null
  effective: EffectiveAiSettings
}

export interface DashboardAiSettingsQueryPayload {
  projectId?: string
}

export interface DashboardAiSettingsSavePayload {
  /** Omitted = dashboard-level global settings. */
  projectId?: string
  useGlobal?: boolean
  provider?: AiProviderId
  /** null clears the override; undefined keeps the stored value. */
  model?: string | null
  /** null clears the override; undefined keeps the stored value. */
  embeddingModel?: string | null
  /** null clears the key; undefined keeps it; a string replaces it. */
  apiKey?: string | null
}

export interface DashboardAiModelsQueryPayload {
  projectId?: string
}

export interface DashboardAiModelsResult {
  models: string[]
  /** Embedding model ids, when the provider exposes them separately. */
  embeddingModels: string[]
  source: AiSettingsSource
  error?: string
}

/* ===== Global config (one per app) ===== */

export type DashboardConfigStatus = 'ok' | 'invalid' | 'not-configured'

export interface DashboardGlobalNvidiaConfig {
  configured: boolean
  apiKeyMask: string | null
  chatModel: string | null
  embeddingModel: string | null
  status: DashboardConfigStatus
  lastVerifiedAt: string | null
}

export interface DashboardConfigUsage {
  projects: number
  usingGlobalAi: number
  usingGlobalOurSlack: number
}

/** Defaults applied to a new project card until it explicitly overrides them. */
export interface DashboardProjectDefaults {
  /** DMs stay off unless the user turns them on for a card or globally. */
  allowDms: 'on' | 'off'
  scheduleEnabled: boolean
  intervalMinutes: DashboardScheduleInterval
  backfillHours: number
  /** Sleep/wake catch-up never reaches further back than this. */
  catchUpCapDays: number
}

export interface DashboardGlobalConfig {
  ourSlack: DashboardTeamWorkspace
  nvidia: DashboardGlobalNvidiaConfig
  usage: DashboardConfigUsage
  defaults: DashboardProjectDefaults
}

export interface DashboardAiTestResult {
  ok: boolean
  error?: string
  models?: number
}

/* ===== Project activity (Dashboard centre, last 14 days) ===== */
