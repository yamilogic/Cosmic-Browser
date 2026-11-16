// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { ProjectAgentPromptSettings } from '../../agent-audit-types'
import type { PersonRole } from './metrics'
import type { DashboardAppId, DashboardMonitor, DashboardTokenSource, ProjectSource, ProjectWorkflowStatus } from './sources'

export type ProjectCardType = 'freelance' | 'content_creation' | 'knowledge_scraper'

export interface ContentPostDraft {
  id: string
  title: string
  content: string
  platform: 'youtube' | 'x' | 'linkedin' | 'substack' | 'custom'
  status: 'idea' | 'draft' | 'review' | 'scheduled' | 'published'
  scheduledFor?: string
  mediaUrls?: string[]
  createdAt: string
  updatedAt: string
}

export interface ContentCreationConfig {
  channels: Array<{
    platform: 'youtube' | 'x' | 'linkedin' | 'substack' | 'custom'
    handle: string
    connected: boolean
  }>
  drafts: ContentPostDraft[]
  defaultTone?: string
}

export interface ScrapedDocument {
  id: string
  url: string
  title: string
  textSnippet: string
  extractedAt: string
  wordCount: number
  tags?: string[]
  contentHash: string
}

export interface TopicDeltaAlert {
  id: string
  topic: string
  summary: string
  sourceUrl: string
  detectedAt: string
  severity: 'info' | 'important' | 'urgent'
}

export interface ProfileHub {
  id: string
  companyId: string
  profileId: string
  name: string
  cardIds: string[]
  allowCrossCardSharing: boolean
  createdAt: string
  updatedAt: string
}

export interface KnowledgeScraperConfig {
  crawlTargets: Array<{
    id: string
    url: string
    label: string
    crawlIntervalMinutes: number
    enabled: boolean
    lastCrawlAt?: string
  }>
  documents: ScrapedDocument[]
  topicDeltas: TopicDeltaAlert[]
  vectorIndexed?: boolean
}

export interface DashboardProject {
  id: string
  /** Root multi-organization company ID this project card belongs to */
  companyId?: string
  /** Specialized card discriminator: freelance (default), content_creation, or knowledge_scraper */
  cardType?: ProjectCardType
  /** Display name, e.g. "Acme redesign". */
  name: string
  /** Client person/company shown on the card. */
  clientName: string
  profileId: string
  teamId: string
  /** Slack app the project reads from (Phase 1: slack only). */
  appId: DashboardAppId
  tokenSource: DashboardTokenSource
  /** Used when tokenSource = manual (vault key, not raw token). */
  manualTokenKey?: string
  /** Workspace display name (v2.2) — stamped at create, drives card header. */
  teamName?: string
  /** Slack user id of the token owner (= the freelancer, not the client). */
  selfUserId?: string
  monitors: DashboardMonitor[]
  contentCreationConfig?: ContentCreationConfig
  knowledgeScraperConfig?: KnowledgeScraperConfig
  /** Project lifecycle/workflow status (Active, Stopped, Removed/Cancelled, Completed) */
  workflowStatus?: ProjectWorkflowStatus
  /** When true, desktop notifications are silenced for this project card */
  muted?: boolean
  /** When true, this project card is hidden from the sidebar view */
  hiddenInSidebar?: boolean
  /** Additive multi-source model (SLK-1) */
  sources?: ProjectSource[]
  sourcePreference?: 'token_first' | 'browser_only'
  /** Automation mode: per_approval = confirm dialog before scrape, autonomous = direct, scheduled = cron */
  scrapeMode?: 'per_approval' | 'autonomous' | 'scheduled'
  /** Cron or human string when scrapeMode === 'scheduled' */
  scrapeSchedule?: string
  /** Per-card visual automation overlay settings override */
  automationOverride?: {
    showLiveBorder?: boolean
    borderStyle?: 'thin' | 'glow'
    showCursorOverlay?: boolean
    showMessageHighlight?: boolean
  }
  /**
   * Our Slack channels this project reads. Empty means none; per-project
   * mapping replaces the legacy global pin set.
   */
  ourSlackChannels?: DashboardMonitor[]
  /** Vault key for a project-specific Our Slack token (advanced override). */
  ourSlackTokenKey?: string
  ourSlackTeamId?: string
  ourSlackTeamName?: string
  /** User-set dates (ISO yyyy-mm-dd) — win over extractedDates. */
  startDate?: string
  endDate?: string
  /** User-set completion 0–100 — wins over auto estimate. */
  manualCompletion?: number
  /** When true, exposes advanced participant role tagging and manual target management in UI. Default false. */
  advanceDashboardControl?: boolean
  /** Explicit participant role mapping: 'me' | 'client' | 'team' | 'bot' */
  personRoles?: Record<string, PersonRole>
  /** Uploaded client requirements documents and project specifications */
  documents?: ProjectDocument[]
  /** Project dashboard rules & overrides (inherit from global, force on, or force off) */
  dashboardRules?: ProjectDashboardRules
  createdAt: string
}

export type DashboardRuleSetting = 'inherit' | 'on' | 'off'

export interface ProjectDashboardRules {
  platforms?: {
    slack?: DashboardRuleSetting
    teams?: DashboardRuleSetting
    whatsapp?: DashboardRuleSetting
  }
  cards?: {
    agentControl?: DashboardRuleSetting
    activityFeed?: DashboardRuleSetting
    attention?: DashboardRuleSetting
    decisionVault?: DashboardRuleSetting
    clientAsk?: DashboardRuleSetting
  }
  agentPrompts?: Record<string, ProjectAgentPromptSettings>
  hideFromDashboard?: boolean
}

export interface ProjectDocument {
  id: string
  name: string
  mimeType: string
  sizeBytes: number
  uploadedAt: string
  extractedText: string
  summary?: string
}
