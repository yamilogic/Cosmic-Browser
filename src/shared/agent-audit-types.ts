export type AgentTriggerType = 'auto_reply' | 'manual_send'
export type AgentChannelType = 'dm' | 'channel' | 'group'
export type AgentPlatformType = 'slack' | 'teams' | 'whatsapp' | 'copilot'

export interface IngestedHistoryMessage {
  user: string
  text: string
  time: string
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

export interface AgentPromptConfig {
  projectId: string
  agentName: string
  platform: AgentPlatformType
  activePersona: string
  customInstructions: string
  ingestRecentCount: number
  injectBlockers: boolean
  injectDeliverables: boolean
}
