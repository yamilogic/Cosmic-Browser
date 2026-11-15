import React, { useState, useMemo, useEffect } from 'react'
import type {
  AgentChannelType,
  AgentExecutionLog,
  AgentTriggerType,
  DashboardExecutionLog
} from '../../../../shared/agent-audit-types'

export interface AgentWorkingHubModalProps {
  open: boolean
  onClose: () => void
  projectName?: string
  projectClient?: string
  platform?: string
  agentName?: string
  agentModel?: string
  logs?: AgentExecutionLog[]
  dashboardLogs?: DashboardExecutionLog[]
}

const DEFAULT_CHAT_LOGS: AgentExecutionLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-11-15 14:32:10',
    triggerType: 'auto_reply',
    channelType: 'dm',
    platform: 'slack',
    channelName: '@Ashutosh',
    sender: 'Client Representative',
    inboundText: 'Hey team, could we get a quick status update on the staging build?',
    ingestedMessages: [
      { user: 'Client Representative', text: 'Hey team, could we get a quick status update on the staging build?', time: '14:32:05', reason: 'Direct inbound client question' },
      { user: 'You', text: 'Working on final component styling right now.', time: '14:20:12', reason: 'Previous context' }
    ],
    contextFactors: ['Client DM inquiry', 'Waiting on response > 5 min', 'Milestone 2 active'],
    personaKey: 'friendly',
    personaLabel: 'Friendly & Warm',
    combinedPrompt: '[ROLE: FRIENDLY & WARM]\n[PROJECT: Ashutosh-testing]\nContext: Staging build ready.\nReply to client politely.',
    agentReply: 'Hi! Yes, the staging build is currently passing verification tests. We will have the full release link ready for you within the next 30 minutes!',
    model: 'Nemotron 3.5',
    status: 'delivered'
  },
  {
    id: 'log-2',
    timestamp: '2026-11-15 14:15:40',
    triggerType: 'manual_send',
    channelType: 'channel',
    platform: 'slack',
    channelName: '#all-agentwork',
    sender: 'Utkarsh Barnwal',
    inboundText: 'What is our current blocker for the client onboarding sync?',
    ingestedMessages: [
      { user: 'Utkarsh Barnwal', text: 'Reviewing cross-channel sync status', time: '14:10:00', reason: 'Topic alignment' },
      { user: 'Utkarsh Barnwal', text: 'What is our current blocker for the client onboarding sync?', time: '14:15:38', reason: 'Explicit team query' }
    ],
    contextFactors: ['Blocker inquiry in channel', 'Extracted 15 historical items'],
    personaKey: 'professional',
    personaLabel: 'Professional',
    combinedPrompt: '[ROLE: PROFESSIONAL]\n[PROJECT: Ashutosh-testing]\nActive Blocker: AWS session tokens pending.\nReply concisely.',
    agentReply: 'Current status: The primary blocker is waiting on the final AWS session credentials. Once received, the onboarding sync will be dispatched immediately.',
    model: 'Nemotron 3.5',
    status: 'delivered'
  },
  {
    id: 'log-3',
    timestamp: '2026-11-15 13:50:22',
    triggerType: 'auto_reply',
    channelType: 'channel',
    platform: 'teams',
    channelName: '#general-dev',
    sender: 'Rajesh Sharma',
    inboundText: '@Slack Agent can we review the timeline for Milestone 2 deliverables?',
    ingestedMessages: [
      { user: 'Rajesh Sharma', text: '@Slack Agent can we review the timeline for Milestone 2 deliverables?', time: '13:50:20', reason: 'Direct bot mention' }
    ],
    contextFactors: ['Direct bot mention in Teams group', 'Milestone deliverable review asked'],
    personaKey: 'executive',
    personaLabel: 'Executive Summary',
    combinedPrompt: '[ROLE: EXECUTIVE]\n[PROJECT: Ashutosh-testing]\nSummarize milestone progress and delivery targets.',
    agentReply: 'Status update: Milestone 2 deliverables are 95% complete with verification tests passing. Delivery is scheduled for today at 16:00 UTC.',
    model: 'Nemotron 3.5',
    status: 'delivered'
  }
]

const DEFAULT_DASHBOARD_LOGS: DashboardExecutionLog[] = [
  {
    id: 'dash-log-1',
    timestamp: '2026-11-15 14:45:00',
    category: 'blockers',
    trigger: 'Periodic Dashboard Ingestion & Synthesis',
    scrapedPlatforms: [
      { platform: 'Slack', count: 14, channels: ['#all-agentwork', '@Ashutosh'] },
      { platform: 'WhatsApp', count: 10, channels: ['Client Group Sync'] },
      { platform: 'Teams', count: 8, channels: ['#general-dev'] }
    ],
    totalMessagesScraped: 32,
    lookbackHours: 24,
    ingestedMessages: [
      { user: 'Utkarsh Barnwal', text: 'Blocker: Waiting on AWS production tokens', time: '14:15:38', platform: 'Slack', channel: '#all-agentwork' },
      { user: 'Client Representative', text: 'When can we test the staging sandbox?', time: '14:32:05', platform: 'WhatsApp', channel: 'Client Group Sync' }
    ],
    cardKey: 'attention',
    personaKey: 'risk_sentinel',
    personaLabel: 'Risk & Blocker Sentinel',
    dispatchedPrompt: '[ROLE: RISK SENTINEL]\n[TARGET: ATTENTION & BLOCKERS CARD]\nAnalyze scraped 32 messages across Slack, WhatsApp, and Teams. Extract unresolved technical blockers and overdue client inquiries.',
    computedOutput: {
      summary: 'Detected 2 high-priority blockers: AWS production credentials pending and client ETA requested on staging sync.',
      extractedItems: [
        'AWS production credentials pending from DevOps',
        'Client ETA requested for staging sandbox in WhatsApp Sync'
      ],
      urgencyScore: 'High (Immediate Action Required)',
      status: 'computed'
    },
    model: 'Nemotron 3.5'
  },
  {
    id: 'dash-log-2',
    timestamp: '2026-11-15 14:00:15',
    category: 'decisions',
    trigger: 'Manual Card Refresh Trigger',
    scrapedPlatforms: [
      { platform: 'Slack', count: 12, channels: ['#all-agentwork'] },
      { platform: 'Teams', count: 9, channels: ['#milestone-deliveries'] }
    ],
    totalMessagesScraped: 21,
    lookbackHours: 48,
    ingestedMessages: [
      { user: 'Client Lead', text: 'We officially approve the Milestone 1 UI architecture layout', time: '13:45:10', platform: 'Teams', channel: '#milestone-deliveries' }
    ],
    cardKey: 'decisionVault',
    personaKey: 'milestone_auditor',
    personaLabel: 'Milestone & Delivery Auditor',
    dispatchedPrompt: '[ROLE: MILESTONE AUDITOR]\n[TARGET: DECISION VAULT CARD]\nExtract confirmed agreements, sign-offs, and critical technical approvals.',
    computedOutput: {
      summary: 'Verified 1 official agreement: Milestone 1 UI architecture officially approved by client lead.',
      extractedItems: [
        'Milestone 1 UI architecture formally approved (Client Lead)',
        'Agreed delivery window for Milestone 2: 16:00 UTC'
      ],
      status: 'synced'
    },
    model: 'Nemotron 3.5'
  },
  {
    id: 'dash-log-3',
    timestamp: '2026-11-15 13:30:44',
    category: 'tasks',
    trigger: 'Inbound Cross-Platform Message Burst',
    scrapedPlatforms: [
      { platform: 'WhatsApp', count: 15, channels: ['Client Group Sync'] }
    ],
    totalMessagesScraped: 15,
    lookbackHours: 12,
    ingestedMessages: [
      { user: 'Client Lead', text: 'Please send over the API documentation before tomorrow morning', time: '13:28:10', platform: 'WhatsApp', channel: 'Client Group Sync' }
    ],
    cardKey: 'clientAsk',
    personaKey: 'task_synthesizer',
    personaLabel: 'Actionable Task Synthesizer',
    dispatchedPrompt: '[ROLE: TASK SYNTHESIZER]\n[TARGET: CLIENT INQUIRIES & TASKS CARD]\nSynthesize outstanding client requests and pending team action items.',
    computedOutput: {
      summary: 'Extracted 1 outstanding deliverable: API documentation package for client review.',
      extractedItems: [
        'Prepare and deliver API documentation before 09:00 AM'
      ],
      urgencyScore: 'Medium',
      status: 'computed'
    },
    model: 'Nemotron 3.5'
  }
]

const StageBox: React.FC<{
  title: string
  titleColor?: string
  badge?: string
  bg?: string
  border?: string
  children: React.ReactNode
}> = ({ title, titleColor = '#60a5fa', badge, bg = '#090b10', border = 'rgba(255, 255, 255, 0.06)', children }) => (
  <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: 8, padding: '12px 14px' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: titleColor, textTransform: 'uppercase' }}>
        {title}
      </span>
      {badge && <span style={{ fontSize: 10, color: '#94a3b8' }}>{badge}</span>}
    </div>
    {children}
  </div>
)

export const AgentWorkingHubModal: React.FC<AgentWorkingHubModalProps> = ({
  open,
  onClose,
  projectName = 'Active Project',
  projectClient,
  platform = 'slack',
  agentName,
  agentModel = 'Nemotron 3.5',
  logs = DEFAULT_CHAT_LOGS,
  dashboardLogs = DEFAULT_DASHBOARD_LOGS
}) => {
  const isDashboard = platform === 'dashboard'
  const effectiveAgentName = agentName || (isDashboard ? 'Dashboard Analytical Copilot' : `${platform.toUpperCase()} Agent`)

  const [chatFilterType, setChatFilterType] = useState<'all' | AgentTriggerType | AgentChannelType>('all')
  const [dashFilterType, setDashFilterType] = useState<'all' | 'blockers' | 'decisions' | 'tasks' | 'timeline'>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')

  const [expandedLogId, setExpandedLogId] = useState<string | null>(() => {
    return isDashboard ? (dashboardLogs[0]?.id || null) : (logs[0]?.id || null)
  })

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const filteredChatLogs = useMemo(() => {
    return logs.filter((log) => {
      if (chatFilterType === 'auto_reply' && log.triggerType !== 'auto_reply') return false
      if (chatFilterType === 'manual_send' && log.triggerType !== 'manual_send') return false
      if (chatFilterType === 'dm' && log.channelType !== 'dm') return false
      if (chatFilterType === 'channel' && log.channelType !== 'channel') return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const textMatch = log.inboundText.toLowerCase().includes(q)
        const replyMatch = log.agentReply.toLowerCase().includes(q)
        const senderMatch = log.sender.toLowerCase().includes(q)
        const chMatch = log.channelName.toLowerCase().includes(q)
        if (!textMatch && !replyMatch && !senderMatch && !chMatch) return false
      }
      return true
    })
  }, [logs, chatFilterType, searchQuery])

  const filteredDashboardLogs = useMemo(() => {
    return dashboardLogs.filter((log) => {
      if (dashFilterType !== 'all' && log.category !== dashFilterType) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const summaryMatch = log.computedOutput.summary.toLowerCase().includes(q)
        const itemsMatch = log.computedOutput.extractedItems.some((item) => item.toLowerCase().includes(q))
        const triggerMatch = log.trigger.toLowerCase().includes(q)
        if (!summaryMatch && !itemsMatch && !triggerMatch) return false
      }
      return true
    })
  }, [dashboardLogs, dashFilterType, searchQuery])

  useEffect(() => {
    if (isDashboard) {
      if (!filteredDashboardLogs.some((l) => l.id === expandedLogId)) {
        setExpandedLogId(filteredDashboardLogs[0]?.id || null)
      }
    } else {
      if (!filteredChatLogs.some((l) => l.id === expandedLogId)) {
        setExpandedLogId(filteredChatLogs[0]?.id || null)
      }
    }
  }, [isDashboard, filteredDashboardLogs, filteredChatLogs, expandedLogId])

  if (!open) return null

  const chatFilters = [
    { key: 'all' as const, label: 'All Executions', icon: '📋', count: logs.length },
    { key: 'auto_reply' as const, label: 'Real-Time Auto-Replies', icon: '⚡', count: logs.filter((l) => l.triggerType === 'auto_reply').length },
    { key: 'manual_send' as const, label: 'Manual Dispatches', icon: '👤', count: logs.filter((l) => l.triggerType === 'manual_send').length },
    { key: 'dm' as const, label: 'Direct Messages (DMs)', icon: '🔒', count: logs.filter((l) => l.channelType === 'dm').length },
    { key: 'channel' as const, label: 'Public Channels', icon: '📢', count: logs.filter((l) => l.channelType === 'channel').length }
  ]

  const dashFilters = [
    { key: 'all' as const, label: 'All Analytical Runs', icon: '📋', count: dashboardLogs.length },
    { key: 'blockers' as const, label: 'Blockers & Attention', icon: '⚠️', count: dashboardLogs.filter((l) => l.category === 'blockers').length },
    { key: 'decisions' as const, label: 'Confirmed Decisions', icon: '💎', count: dashboardLogs.filter((l) => l.category === 'decisions').length },
    { key: 'tasks' as const, label: 'Client Inquiries & Asks', icon: '📬', count: dashboardLogs.filter((l) => l.category === 'tasks').length }
  ]

  return (
    <div
      className="add-platform-backdrop"
      style={{ zIndex: 1200 }}
      data-testid="agent-working-hub-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="add-platform-panel accounts-hub-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-working-hub-title"
        style={{
          width: 'min(1280px, 96vw)',
          height: 'min(88vh, 800px)',
          maxHeight: 'min(88vh, 800px)',
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#f8fafc',
          background: '#0d0f17',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 12,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.75)',
          userSelect: 'none'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'var(--surface-2, #151822)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'rgba(234, 179, 8, 0.15)',
                border: '1px solid rgba(234, 179, 8, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20
              }}
            >
              <span>⚡</span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2
                  id="agent-working-hub-title"
                  style={{ margin: 0, fontSize: 17, fontWeight: 600, color: '#f8fafc' }}
                >
                  {isDashboard ? 'Dashboard Ingestion & Card Generation Audit Trail' : 'Agent Working & Execution Audit Trail'}
                </h2>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 650,
                    color: '#4ade80',
                    background: 'rgba(74, 222, 128, 0.12)',
                    border: '1px solid rgba(74, 222, 128, 0.25)',
                    padding: '2px 8px',
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <span>●</span> Live Agent Audit
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 650,
                    color: isDashboard ? '#facc15' : '#60a5fa',
                    background: isDashboard ? 'rgba(234, 179, 8, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                    border: `1px solid ${isDashboard ? 'rgba(234, 179, 8, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`,
                    padding: '2px 8px',
                    borderRadius: 4
                  }}
                >
                  {effectiveAgentName} • {agentModel}
                </span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: '#94a3b8' }}>
                Project: <strong style={{ color: '#e2e8f0' }}>{projectName}</strong>
                {projectClient ? ` • Client: ${projectClient}` : ''} • Detailed decision breakdown for every reply and message ingested
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Working Hub"
              title="Close Working Hub"
              style={{
                fontSize: 13,
                padding: '6px 14px',
                borderRadius: 8,
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#94a3b8',
                cursor: 'pointer',
                fontWeight: 500
              }}
            >
              ✕ Close
            </button>
          </div>
        </header>

        {/* 2-Column Main Workspace */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Left Filter Rail */}
          <aside
            style={{
              width: 270,
              borderRight: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'var(--surface, #11131a)',
              padding: '16px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              overflowY: 'auto'
            }}
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search triggers or replies..."
              style={{
                width: '100%',
                background: '#090b10',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 8,
                padding: '7px 10px',
                fontSize: 12,
                color: '#f8fafc',
                outline: 'none'
              }}
            />

            <div
              style={{
                fontSize: 11,
                fontWeight: 650,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                padding: '6px 8px 2px'
              }}
            >
              {isDashboard ? 'Analytical Categories' : 'Execution Categories'}
            </div>

            {isDashboard ? (
              dashFilters.map((f) => {
                const isSelected = dashFilterType === f.key
                return (
                  <button
                    key={f.key}
                    type="button"
                    data-testid={`filter-${f.key}`}
                    onClick={() => setDashFilterType(f.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: isSelected ? 'rgba(234, 179, 8, 0.18)' : 'transparent',
                      color: isSelected ? '#facc15' : '#cbd5e1',
                      border: isSelected ? '1px solid rgba(234, 179, 8, 0.35)' : '1px solid transparent',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: isSelected ? 600 : 400,
                      textAlign: 'left',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>{f.icon}</span>
                      <span>{f.label}</span>
                    </div>
                    <span style={{ fontSize: 10.5, color: isSelected ? '#facc15' : '#64748b', background: 'rgba(255, 255, 255, 0.05)', padding: '2px 6px', borderRadius: 4 }}>
                      {f.count}
                    </span>
                  </button>
                )
              })
            ) : (
              chatFilters.map((f) => {
                const isSelected = chatFilterType === f.key
                return (
                  <button
                    key={f.key}
                    type="button"
                    data-testid={`filter-${f.key}`}
                    onClick={() => setChatFilterType(f.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: isSelected ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                      color: isSelected ? '#60a5fa' : '#cbd5e1',
                      border: isSelected ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: isSelected ? 600 : 400,
                      textAlign: 'left',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>{f.icon}</span>
                      <span>{f.label}</span>
                    </div>
                    <span style={{ fontSize: 10.5, color: isSelected ? '#60a5fa' : '#64748b', background: 'rgba(255, 255, 255, 0.05)', padding: '2px 6px', borderRadius: 4 }}>
                      {f.count}
                    </span>
                  </button>
                )
              })
            )}
          </aside>

          {/* Right Area */}
          <main
            style={{
              flex: 1,
              padding: '20px 24px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              background: 'var(--bg-page, #0b0d14)'
            }}
          >
            {isDashboard ? (
              filteredDashboardLogs.length === 0 ? (
                <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b', fontSize: 13 }}>
                  No dashboard ingestion logs match the current filter.
                </div>
              ) : (
                filteredDashboardLogs.map((log) => {
                  const isExpanded = expandedLogId === log.id
                  return (
                    <div
                      key={log.id}
                      data-testid={`dashboard-execution-log-card-${log.id}`}
                      style={{
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: 12,
                        padding: '18px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 14
                      }}
                    >
                      {/* Log Header */}
                      <div
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: 'rgba(234, 179, 8, 0.15)',
                              color: '#facc15',
                              border: '1px solid rgba(234, 179, 8, 0.3)'
                            }}
                          >
                            📊 {log.trigger}
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 650, color: '#f8fafc' }}>
                            Target: {log.cardKey.toUpperCase()}
                          </span>
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>
                            {log.totalMessagesScraped} msgs scraped across {log.scrapedPlatforms.length} platforms
                          </span>
                          <span style={{ fontSize: 11, color: '#64748b' }}>• {log.timestamp}</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 10.5, fontWeight: 650, color: '#4ade80', background: 'rgba(74, 222, 128, 0.1)', border: '1px solid rgba(74, 222, 128, 0.25)', padding: '2px 8px', borderRadius: 4 }}>
                            ✓ {log.computedOutput.status.toUpperCase()}
                          </span>
                          <span style={{ fontSize: 12, color: '#94a3b8' }}>{isExpanded ? '▲' : '▼'}</span>
                        </div>
                      </div>

                      {/* 4-Stage Breakdown */}
                      {isExpanded && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6, paddingTop: 12, borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
                          <StageBox title="Stage 1: Scraped Sources & Lookback Limits">
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              {log.scrapedPlatforms.map((p, idx) => (
                                <span key={idx} style={{ fontSize: 11, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', padding: '3px 8px', borderRadius: 4, color: '#cbd5e1' }}>
                                  🌐 {p.platform}: {p.count} msgs ({p.channels.join(', ')})
                                </span>
                              ))}
                              <span style={{ fontSize: 11, color: '#94a3b8', padding: '3px 6px' }}>Lookback: Last {log.lookbackHours}h</span>
                            </div>
                          </StageBox>

                          <StageBox title={`Stage 2: Filtered Raw Ingestion per Channel (${log.ingestedMessages.length} sample items)`} titleColor="#c084fc">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              {log.ingestedMessages.map((msg, i) => (
                                <div key={i} style={{ fontSize: 11.5, color: '#94a3b8', padding: '4px 8px', background: 'rgba(0,0,0,0.2)', borderRadius: 4, display: 'flex', justifyContent: 'space-between' }}>
                                  <span><strong style={{ color: '#cbd5e1' }}>[{msg.platform || 'Slack'}] {msg.user}:</strong> &ldquo;{msg.text}&rdquo;</span>
                                  <span style={{ fontSize: 10, color: '#64748b' }}>{msg.time}</span>
                                </div>
                              ))}
                            </div>
                          </StageBox>

                          <StageBox title="Stage 3: Card-Specific Analysis Prompts Dispatched" titleColor="#f59e0b" badge={`Persona: ${log.personaLabel}`}>
                            <pre style={{ margin: 0, fontSize: 11, color: '#a5b4fc', background: '#040608', padding: '8px 10px', borderRadius: 6, fontFamily: 'monospace', whiteSpace: 'pre-wrap', maxHeight: 120, overflowY: 'auto' }}>
                              {log.dispatchedPrompt}
                            </pre>
                          </StageBox>

                          <StageBox
                            title="Stage 4: Computed Dashboard Output & Extracted Items"
                            titleColor="#4ade80"
                            bg="rgba(74, 222, 128, 0.05)"
                            border="rgba(74, 222, 128, 0.2)"
                            badge={log.computedOutput.urgencyScore ? `⚠️ ${log.computedOutput.urgencyScore}` : undefined}
                          >
                            <div style={{ fontSize: 12.5, color: '#f8fafc', marginBottom: 6 }}>{log.computedOutput.summary}</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                              {log.computedOutput.extractedItems.map((item, idx) => (
                                <div key={idx} style={{ fontSize: 11.5, color: '#86efac' }}>• {item}</div>
                              ))}
                            </div>
                          </StageBox>
                        </div>
                      )}
                    </div>
                  )
                })
              )
            ) : (
              filteredChatLogs.length === 0 ? (
                <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b', fontSize: 13 }}>
                  No execution logs match the current filter.
                </div>
              ) : (
                filteredChatLogs.map((log) => {
                  const isExpanded = expandedLogId === log.id
                  return (
                    <div
                      key={log.id}
                      data-testid={`execution-log-card-${log.id}`}
                      style={{
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: 12,
                        padding: '18px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 14
                      }}
                    >
                      <div
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: log.triggerType === 'auto_reply' ? 'rgba(234, 179, 8, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                              color: log.triggerType === 'auto_reply' ? '#facc15' : '#60a5fa',
                              border: `1px solid ${log.triggerType === 'auto_reply' ? 'rgba(234, 179, 8, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`
                            }}
                          >
                            {log.triggerType === 'auto_reply' ? '⚡ Real-Time Auto-Reply' : '👤 Manual Dispatch'}
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 650, color: '#f8fafc' }}>{log.channelName}</span>
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>by {log.sender}</span>
                          <span style={{ fontSize: 11, color: '#64748b' }}>• {log.timestamp}</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 10.5, fontWeight: 650, color: '#4ade80', background: 'rgba(74, 222, 128, 0.1)', border: '1px solid rgba(74, 222, 128, 0.25)', padding: '2px 8px', borderRadius: 4 }}>
                            ✓ Delivered
                          </span>
                          <span style={{ fontSize: 12, color: '#94a3b8' }}>{isExpanded ? '▲' : '▼'}</span>
                        </div>
                      </div>

                      {isExpanded && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6, paddingTop: 12, borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
                          <StageBox title="Stage 1: Inbound Client Message" badge={`(${log.channelType.toUpperCase()})`}>
                            <div style={{ fontSize: 12.5, color: '#e2e8f0', lineHeight: 1.4 }}>&ldquo;{log.inboundText}&rdquo;</div>
                          </StageBox>

                          <StageBox title={`Stage 2: Context Factors & Messages Ingested (${log.ingestedMessages.length} msgs)`} titleColor="#c084fc">
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                              {log.contextFactors.map((f, idx) => (
                                <span key={idx} style={{ fontSize: 10.5, color: '#cbd5e1', background: 'rgba(255, 255, 255, 0.06)', padding: '2px 8px', borderRadius: 4, border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                  🎯 {f}
                                </span>
                              ))}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              {log.ingestedMessages.map((msg, i) => (
                                <div key={i} style={{ fontSize: 11.5, color: '#94a3b8', padding: '4px 8px', background: 'rgba(0,0,0,0.2)', borderRadius: 4, display: 'flex', justifyContent: 'space-between' }}>
                                  <span><strong style={{ color: '#cbd5e1' }}>{msg.user}:</strong> &ldquo;{msg.text}&rdquo;</span>
                                  {msg.reason && <span style={{ fontSize: 10, color: '#64748b', fontStyle: 'italic' }}>{msg.reason}</span>}
                                </div>
                              ))}
                            </div>
                          </StageBox>

                          <StageBox title="Stage 3: Combined Dispatched Prompt" titleColor="#f59e0b" badge={`Model: ${log.model} • Persona: ${log.personaLabel}`}>
                            <pre style={{ margin: 0, fontSize: 11, color: '#a5b4fc', background: '#040608', padding: '8px 10px', borderRadius: 6, fontFamily: 'monospace', whiteSpace: 'pre-wrap', maxHeight: 120, overflowY: 'auto' }}>
                              {log.combinedPrompt}
                            </pre>
                          </StageBox>

                          <StageBox title="Stage 4: Agent Response Sent" titleColor="#4ade80" bg="rgba(74, 222, 128, 0.05)" border="rgba(74, 222, 128, 0.2)" badge={`• Delivered to ${log.channelName}`}>
                            <div style={{ fontSize: 12.5, color: '#f8fafc', lineHeight: 1.4 }}>&ldquo;{log.agentReply}&rdquo;</div>
                          </StageBox>
                        </div>
                      )}
                    </div>
                  )
                })
              )
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
