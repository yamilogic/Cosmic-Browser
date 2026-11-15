export type AgentTriggerType = 'auto_reply' | 'manual_send'
export type AgentChannelType = 'dm' | 'channel' | 'group'
export type AgentPlatformType = 'slack' | 'teams' | 'whatsapp' | 'dashboard' | 'copilot'
export type DashboardCardKey = 'attention' | 'decisionVault' | 'clientAsk' | 'activityFeed' | 'agentControl'

export interface IngestedHistoryMessage {
  user: string
  text: string
  time: string
  channel?: string
  platform?: string
  reason?: string
}

export interface AgentExecutionLog {
  id: string
  timestamp: string
  triggerType: AgentTriggerType
  channelType: AgentChannelType
  platform: AgentPlatformType
  channelName: string
  sender: string
  inboundText: string
  ingestedMessages: IngestedHistoryMessage[]
  contextFactors: string[]
  personaKey: string
  personaLabel: string
  combinedPrompt: string
  agentReply: string
  model: string
  status: 'delivered' | 'approved' | 'pending'
}

export interface CardPromptOverrides {
  attention?: string
  decisionVault?: string
  clientAsk?: string
  activityFeed?: string
  agentControl?: string
}

export interface ScrapeLimitsConfig {
  maxMessagesPerPlatform: number
  lookbackHours: number
  includeDirectMessages: boolean
}

export interface ProjectAgentPromptSettings {
  activePersona?: string
  customInstructions?: string
  ingestRecentCount?: number
  injectBlockers?: boolean
  injectDeliverables?: boolean
  cardPrompts?: CardPromptOverrides
  scrapeLimits?: ScrapeLimitsConfig
}

export interface AgentPromptConfig {
  projectId: string
  agentName: string
  platform: AgentPlatformType
  activePersona: string
  customInstructions: string
  ingestRecentCount: number
  injectBlockers: boolean
  injectDeliverables: boolean
  cardPrompts?: CardPromptOverrides
  scrapeLimits?: ScrapeLimitsConfig
}

export interface ScrapedPlatformBreakdown {
  platform: string
  count: number
  channels: string[]
}

export interface DashboardExecutionLog {
  id: string
  timestamp: string
  category: 'all' | 'blockers' | 'decisions' | 'tasks' | 'timeline'
  trigger: string
  scrapedPlatforms: ScrapedPlatformBreakdown[]
  totalMessagesScraped: number
  lookbackHours: number
  ingestedMessages: IngestedHistoryMessage[]
  cardKey: DashboardCardKey | 'global'
  personaKey: string
  personaLabel: string
  dispatchedPrompt: string
  computedOutput: {
    summary: string
    extractedItems: string[]
    urgencyScore?: string
    status: 'computed' | 'synced'
  }
  model: string
}
