import React, { useState, useMemo, useEffect } from 'react'
import type { AgentExecutionLog, AgentTriggerType, AgentChannelType } from '../../../../shared/agent-audit-types'

export interface AgentWorkingHubModalProps {
  open: boolean
  onClose: () => void
  projectName?: string
  projectClient?: string
  platform?: string
  agentName?: string
  agentModel?: string
  logs?: AgentExecutionLog[]
}

const DEFAULT_MOCK_LOGS: AgentExecutionLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-11-15 14:35:12',
    triggerType: 'auto_reply',
    channelType: 'dm',
    platform: 'slack',
    channelName: '@Ankita Manna',
    sender: 'Ankita Manna',
    inboundText: 'Hi Ashutosh, can you share an update on the client project settings and when the build is ready?',
    ingestedMessages: [
      { user: 'Ankita Manna', text: 'Working on updating the client contract today', time: '14:20:01', reason: 'Recent thread context' },
      { user: 'Ashutosh', text: 'Sure, we have initiated the core overhaul and are testing builds', time: '14:22:15', reason: 'Previous response' },
      { user: 'Ankita Manna', text: 'Hi Ashutosh, can you share an update on the client project settings and when the build is ready?', time: '14:35:10', reason: 'Direct trigger question' }
    ],
    contextFactors: ['Direct message question detected', 'Active milestone deliverable referenced', 'Read last 20 channel messages'],
    personaKey: 'friendly',
    personaLabel: 'Friendly & Warm',
    combinedPrompt: '[ROLE: FRIENDLY]\n[PROJECT: Ashutosh-testing]\n[HISTORY: 3 messages]\n[INSTRUCTION]: Reply politely with timeline status.',
    agentReply: 'Hi @Ankita Manna! Thanks for reaching out 😊 The client project settings update is completed and we have verified the build. Everything is running smoothly!',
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

export const AgentWorkingHubModal: React.FC<AgentWorkingHubModalProps> = ({
  open,
  onClose,
  projectName = 'Active Project',
  projectClient,
  agentName = 'Slack Agent',
  agentModel = 'Nemotron 3.5',
  logs = DEFAULT_MOCK_LOGS
}) => {
  const [filterType, setFilterType] = useState<'all' | AgentTriggerType | AgentChannelType>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedLogId, setExpandedLogId] = useState<string | null>(logs[0]?.id || null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (filterType === 'auto_reply' && log.triggerType !== 'auto_reply') return false
      if (filterType === 'manual_send' && log.triggerType !== 'manual_send') return false
      if (filterType === 'dm' && log.channelType !== 'dm') return false
      if (filterType === 'channel' && log.channelType !== 'channel') return false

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
  }, [logs, filterType, searchQuery])

  if (!open) return null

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
          width: 'min(1320px, 96vw)',
          height: 'min(90vh, 840px)',
          maxHeight: 'min(90vh, 840px)',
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
                  Agent Working &amp; Execution Audit Trail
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
                    color: '#60a5fa',
                    background: 'rgba(59, 130, 246, 0.15)',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                    padding: '2px 8px',
                    borderRadius: 4
                  }}
                >
                  {agentName} • {agentModel}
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
          {/* Left Filter Rail (270px) */}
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
            {/* Search Input */}
            <input
              type="text"
              placeholder="Search triggers or replies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
              Execution Categories
            </div>

            {/* Filter buttons */}
            {[
              { key: 'all', label: 'All Executions', count: logs.length, icon: '📋' },
              { key: 'auto_reply', label: 'Real-Time Auto-Replies', count: logs.filter((l) => l.triggerType === 'auto_reply').length, icon: '⚡' },
              { key: 'manual_send', label: 'Manual Dispatches', count: logs.filter((l) => l.triggerType === 'manual_send').length, icon: '👤' },
              { key: 'dm', label: 'Direct Messages (DMs)', count: logs.filter((l) => l.channelType === 'dm').length, icon: '💬' },
              { key: 'channel', label: 'Public Channels', count: logs.filter((l) => l.channelType === 'channel').length, icon: '📢' }
            ].map((f) => {
              const isSelected = filterType === f.key
              return (
                <button
                  key={f.key}
                  type="button"
                  data-testid={`filter-${f.key}`}
                  onClick={() => setFilterType(f.key as any)}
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
                  <span
                    style={{
                      fontSize: 10.5,
                      color: isSelected ? '#60a5fa' : '#64748b',
                      background: 'rgba(255, 255, 255, 0.05)',
                      padding: '2px 6px',
                      borderRadius: 4
                    }}
                  >
                    {f.count}
                  </span>
                </button>
              )
            })}
          </aside>

          {/* Right Main Panel: 4-Stage Execution Timeline */}
          <main
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px 32px',
              background: 'var(--bg-page, #0b0d14)',
              display: 'flex',
              flexDirection: 'column',
              gap: 20
            }}
          >
            {filteredLogs.length === 0 ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 300,
                  color: '#64748b',
                  fontSize: 13
                }}
              >
                No execution logs match the selected filter.
              </div>
            ) : (
              filteredLogs.map((log) => {
                const isExpanded = expandedLogId === log.id
                return (
                  <div
                    key={log.id}
                    data-testid={`execution-log-card-${log.id}`}
                    style={{
                      background: 'rgba(15, 23, 42, 0.65)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: 12,
                      padding: '18px 20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 14
                    }}
                  >
                    {/* Log Card Summary Header */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer'
                      }}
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
                        <span style={{ fontSize: 13, fontWeight: 650, color: '#f8fafc' }}>
                          {log.channelName}
                        </span>
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>by {log.sender}</span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>• {log.timestamp}</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 650,
                            color: '#4ade80',
                            background: 'rgba(74, 222, 128, 0.1)',
                            border: '1px solid rgba(74, 222, 128, 0.25)',
                            padding: '2px 8px',
                            borderRadius: 4
                          }}
                        >
                          ✓ Delivered
                        </span>
                        <span style={{ fontSize: 12, color: '#94a3b8' }}>{isExpanded ? '▲' : '▼'}</span>
                      </div>
                    </div>

                    {/* 4-Stage Pipeline Breakdown (Expanded) */}
                    {isExpanded && (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 12,
                          marginTop: 6,
                          paddingTop: 12,
                          borderTop: '1px solid rgba(255, 255, 255, 0.06)'
                        }}
                      >
                        {/* Stage 1: Inbound Message */}
                        <div
                          style={{
                            background: '#090b10',
                            border: '1px solid rgba(255, 255, 255, 0.06)',
                            borderRadius: 8,
                            padding: '12px 14px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#60a5fa', textTransform: 'uppercase' }}>
                              Stage 1: Inbound Client Message
                            </span>
                            <span style={{ fontSize: 10, color: '#64748b' }}>({log.channelType.toUpperCase()})</span>
                          </div>
                          <div style={{ fontSize: 12.5, color: '#e2e8f0', lineHeight: 1.4 }}>
                            &ldquo;{log.inboundText}&rdquo;
                          </div>
                        </div>

                        {/* Stage 2: Ingested Context & Factors */}
                        <div
                          style={{
                            background: '#090b10',
                            border: '1px solid rgba(255, 255, 255, 0.06)',
                            borderRadius: 8,
                            padding: '12px 14px'
                          }}
                        >
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#c084fc', textTransform: 'uppercase', marginBottom: 6 }}>
                            Stage 2: Context Factors &amp; Messages Ingested ({log.ingestedMessages.length} msgs)
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                            {log.contextFactors.map((f, idx) => (
                              <span
                                key={idx}
                                style={{
                                  fontSize: 10.5,
                                  color: '#cbd5e1',
                                  background: 'rgba(255, 255, 255, 0.06)',
                                  padding: '2px 8px',
                                  borderRadius: 4,
                                  border: '1px solid rgba(255, 255, 255, 0.08)'
                                }}
                              >
                                🎯 {f}
                              </span>
                            ))}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {log.ingestedMessages.map((msg, i) => (
                              <div
                                key={i}
                                style={{
                                  fontSize: 11.5,
                                  color: '#94a3b8',
                                  padding: '4px 8px',
                                  background: 'rgba(0,0,0,0.2)',
                                  borderRadius: 4,
                                  display: 'flex',
                                  justifyContent: 'space-between'
                                }}
                              >
                                <span>
                                  <strong style={{ color: '#cbd5e1' }}>{msg.user}:</strong> &ldquo;{msg.text}&rdquo;
                                </span>
                                {msg.reason && (
                                  <span style={{ fontSize: 10, color: '#64748b', fontStyle: 'italic' }}>
                                    {msg.reason}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Stage 3: Combined Dispatched Prompt */}
                        <div
                          style={{
                            background: '#090b10',
                            border: '1px solid rgba(255, 255, 255, 0.06)',
                            borderRadius: 8,
                            padding: '12px 14px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase' }}>
                              Stage 3: Combined Dispatched Prompt
                            </span>
                            <span style={{ fontSize: 10.5, color: '#cbd5e1' }}>Model: {log.model} • Persona: {log.personaLabel}</span>
                          </div>
                          <pre
                            style={{
                              margin: 0,
                              fontSize: 11,
                              color: '#a5b4fc',
                              background: '#040608',
                              padding: '8px 10px',
                              borderRadius: 6,
                              fontFamily: 'monospace',
                              whiteSpace: 'pre-wrap',
                              maxHeight: 120,
                              overflowY: 'auto'
                            }}
                          >
                            {log.combinedPrompt}
                          </pre>
                        </div>

                        {/* Stage 4: Agent Generated Reply */}
                        <div
                          style={{
                            background: 'rgba(74, 222, 128, 0.05)',
                            border: '1px solid rgba(74, 222, 128, 0.2)',
                            borderRadius: 8,
                            padding: '12px 14px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#4ade80', textTransform: 'uppercase' }}>
                              Stage 4: Agent Response Sent
                            </span>
                            <span style={{ fontSize: 10.5, color: '#94a3b8' }}>• Delivered to {log.channelName}</span>
                          </div>
                          <div style={{ fontSize: 12.5, color: '#f8fafc', lineHeight: 1.45, fontWeight: 500 }}>
                            {log.agentReply}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
