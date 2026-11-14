/**
 * Company Contract — Root multi-organization wrapper for Cosmic-Browser.
 */

export interface CompanyObservabilityConfig {
  retentionDays?: number
  enabled?: boolean
  errorThresholdPercent?: number
  alertWebhookUrl?: string
}

export interface CompanyGlobalSettings {
  rules?: Record<string, string | boolean | number>
  teamWorkspaces?: string[]
  observabilityConfig?: CompanyObservabilityConfig
}

export interface Company {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  defaultProfileId?: string
  globalSettings?: CompanyGlobalSettings
  customDomain?: string
}

export interface CompanySummary {
  id: string
  name: string
  profileCount: number
  cardCount: number
  createdAt: string
}

export interface CreateCompanyPayload {
  name: string
}

export interface UpdateCompanyPayload {
  name?: string
  globalSettings?: CompanyGlobalSettings
  defaultProfileId?: string
}
