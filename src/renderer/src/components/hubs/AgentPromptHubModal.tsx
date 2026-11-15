import React, { useState, useMemo, useEffect } from 'react'
import type {
  AgentPlatformType,
  AgentPromptConfig,
  CardPromptOverrides,
  ProjectAgentPromptSettings
} from '../../../../shared/agent-audit-types'

export interface AgentPromptHubModalProps {
  open: boolean
  onClose: () => void
  projectName?: string
  projectClient?: string
  platform?: string
  agentName?: string
  agentModel?: string
  initialSettings?: ProjectAgentPromptSettings
  onSavePrompt?: (config: AgentPromptConfig) => void
  onResetPrompt?: () => void
}

interface PersonaOption {
  key: string
  label: string
  icon: string
  description: string
  baseInstruction: string
}

const CHAT_PERSONAS: PersonaOption[] = [
  {
    key: 'professional',
    label: 'Professional',
    icon: '👔',
    description: 'Crisp, formal, objective enterprise communication (Default)',
    baseInstruction:
      'You are a professional enterprise representative. Respond concisely, politely, and factually with polished business phrasing. Maintain composure, clarity, and precision.'
  },
  {
    key: 'friendly',
    label: 'Friendly & Warm',
    icon: '😊',
    description: 'Approachable, polite, enthusiastic, conversational',
    baseInstruction:
      'You are a warm, approachable, and encouraging teammate. Use friendly, engaging language, cheerful politeness, and empathetic support while remaining productive.'
  },
  {
    key: 'concise',
    label: 'Direct & Concise',
    icon: '⚡',
    description: 'Minimalist, bullet-pointed, zero fluff',
    baseInstruction:
      'Provide direct, minimalist answers in short bullet points. Do not include pleasantries, filler phrases, conversational preamble, or redundant sign-offs.'
  },
  {
    key: 'empathetic',
    label: 'Empathetic',
    icon: '🤝',
    description: 'Caring, reassuring, supportive client-success tone',
    baseInstruction:
      'You are deeply caring, patient, and considerate ("a good person"). Acknowledge concerns reassuringly, prioritize client success, offer generous assistance, and convey genuine partnership.'
  },
  {
    key: 'technical',
    label: 'Technical & Detailed',
    icon: '🛠️',
    description: 'In-depth engineering explanations with specifications',
    baseInstruction:
      'Provide rigorous, detailed technical explanations. Include exact architectural specifications, code references, parameter details, and structured troubleshooting steps.'
  },
  {
    key: 'executive',
    label: 'Executive Summary',
    icon: '📊',
    description: 'High-level milestones, deliverables, blockers, and decisions',
    baseInstruction:
      'Provide a high-level executive summary. Focus strictly on key milestone progress, deliverable completion, active blockers, risks, and pending executive decisions.'
  }
]

const DASHBOARD_ANALYTICAL_PERSONAS: PersonaOption[] = [
  {
    key: 'executive_briefing',
    label: 'Executive Briefing',
    icon: '📊',
    description: 'High-level deliverables, financial milestones, and cross-platform summaries (Default)',
    baseInstruction:
      'You are an executive cross-platform project supervisor. Analyze all ingested platform streams to produce concise, high-level summaries focusing strictly on milestone delivery dates, key risks, and confirmed financial decisions.'
  },
  {
    key: 'risk_sentinel',
    label: 'Risk & Blocker Sentinel',
    icon: '🛡️',
    description: 'Aggressively flags unanswered inquiries, overdue deliverables, and critical blockers',
    baseInstruction:
      'You are a vigilant risk auditor. Scrutinize messages for unanswered questions, unresolved technical dependencies, missed client deadlines, or emerging conflicts across all channels.'
  },
  {
    key: 'milestone_auditor',
    label: 'Milestone & Delivery Auditor',
    icon: '🎯',
    description: 'Tracks confirmed agreements, client sign-offs, and requirement completions',
    baseInstruction:
      'Focus strictly on milestone progress and delivery requirements. Only verify items where explicit client sign-off or mutual approval has been stated in the communication stream.'
  },
  {
    key: 'task_synthesizer',
    label: 'Actionable Task Synthesizer',
    icon: '⚡',
    description: 'Converts conversation discussions into structured, prioritized action items',
    baseInstruction:
      'Synthesize incoming discussion into prioritized actionable tasks. Extract pending user action items, client asks, and technical follow-ups with clear accountability.'
  }
]

type DashboardCardTabKey = 'global' | 'attention' | 'decisionVault' | 'clientAsk' | 'activityFeed'

const DASHBOARD_CARD_TABS: { key: DashboardCardTabKey; label: string; icon: string; targetDesc: string }[] = [
  {
    key: 'global',
    label: 'Global Analysis',
    icon: '🌐',
    targetDesc: 'Overall cross-platform reasoning and executive status synthesis.'
  },
  {
    key: 'attention',
    label: 'Attention & Blockers',
    icon: '⚠️',
    targetDesc: 'Extract and prioritize urgent client questions, technical blockers, and overdue replies.'
  },
  {
    key: 'decisionVault',
    label: 'Decision Vault',
    icon: '💎',
    targetDesc: 'Identify confirmed agreements, architectural decisions, and client sign-offs.'
  },
  {
    key: 'clientAsk',
    label: 'Client Inquiries',
    icon: '📬',
    targetDesc: 'Track pending deliverables, action requests, and questions waiting on our response.'
  },
  {
    key: 'activityFeed',
    label: 'Activity Stream',
    icon: '📜',
    targetDesc: 'Filter and summarize milestone events, commits, and multiplatform timeline updates.'
  }
]

const DEFAULT_CARD_PROMPTS: CardPromptOverrides = {
  attention: 'Flag any unanswered client question older than 2 hours. Highlight blocking technical credentials or approvals.',
  decisionVault: 'Only extract decisions where both client and team explicitly confirmed with "agreed", "approved", or "signed off".',
  clientAsk: 'List outstanding client deliverables, upcoming demo requests, and open inquiries with explicit target dates.',
  activityFeed: 'Summarize high-signal project events while discarding conversational chit-chat and greetings.'
}

export const AgentPromptHubModal: React.FC<AgentPromptHubModalProps> = ({
  open,
  onClose,
  projectName = 'Active Project',
  projectClient,
  platform = 'slack',
  agentName,
  agentModel = 'Nemotron 3.5',
  initialSettings,
  onSavePrompt,
  onResetPrompt
}) => {
  const isDashboard = platform === 'dashboard'
  const effectiveAgentName = agentName || (isDashboard ? 'Dashboard Analytical Copilot' : `${platform.toUpperCase()} Agent`)

  const personas = isDashboard ? DASHBOARD_ANALYTICAL_PERSONAS : CHAT_PERSONAS

  const [selectedPersonaKey, setSelectedPersonaKey] = useState<string>(() => {
    return initialSettings?.activePersona || (isDashboard ? 'executive_briefing' : 'friendly')
  })

  const [customInstructions, setCustomInstructions] = useState<string>(() => {
    return initialSettings?.customInstructions || (
      isDashboard
        ? 'Synthesize cross-platform discussions into clear executive metrics. Prioritize verified client requests.'
        : 'Prioritize clear timeline updates for client inquiries. Always clarify scope before committing to new requests.'
    )
  })

  const [cardPrompts, setCardPrompts] = useState<CardPromptOverrides>(() => {
    return initialSettings?.cardPrompts || DEFAULT_CARD_PROMPTS
  })

  const [activeCardTab, setActiveCardTab] = useState<DashboardCardTabKey>('global')
  const [ingestCount, setIngestCount] = useState<number>(() => initialSettings?.ingestRecentCount || 20)
  const [lookbackHours, setLookbackHours] = useState<number>(() => initialSettings?.scrapeLimits?.lookbackHours || 24)
  const [maxScrapePerPlatform, setMaxScrapePerPlatform] = useState<number>(() => initialSettings?.scrapeLimits?.maxMessagesPerPlatform || 25)
  const [injectBlockers, setInjectBlockers] = useState<boolean>(() => initialSettings?.injectBlockers ?? true)
  const [injectDeliverables, setInjectDeliverables] = useState<boolean>(() => initialSettings?.injectDeliverables ?? true)
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false)

  // Sync state when initialSettings change or platform switches
  useEffect(() => {
    if (initialSettings) {
      if (initialSettings.activePersona) setSelectedPersonaKey(initialSettings.activePersona)
      if (initialSettings.customInstructions !== undefined) setCustomInstructions(initialSettings.customInstructions)
      if (initialSettings.cardPrompts) setCardPrompts({ ...DEFAULT_CARD_PROMPTS, ...initialSettings.cardPrompts })
      if (initialSettings.ingestRecentCount) setIngestCount(initialSettings.ingestRecentCount)
      if (initialSettings.scrapeLimits?.lookbackHours) setLookbackHours(initialSettings.scrapeLimits.lookbackHours)
      if (initialSettings.scrapeLimits?.maxMessagesPerPlatform) setMaxScrapePerPlatform(initialSettings.scrapeLimits.maxMessagesPerPlatform)
    } else {
      setSelectedPersonaKey(isDashboard ? 'executive_briefing' : 'friendly')
      setCustomInstructions(
        isDashboard
          ? 'Synthesize cross-platform discussions into clear executive metrics. Prioritize verified client requests.'
          : 'Prioritize clear timeline updates for client inquiries. Always clarify scope before committing to new requests.'
      )
      setCardPrompts(DEFAULT_CARD_PROMPTS)
    }
  }, [initialSettings, isDashboard, platform])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const activePersona = useMemo(() => {
    return personas.find((p) => p.key === selectedPersonaKey) || personas[0]
  }, [personas, selectedPersonaKey])

  // Live Assembled Prompt Preview
  const assembledPrompt = useMemo(() => {
    const lines: string[] = []
    lines.push(`[ROLE & TONE: ${activePersona.label.toUpperCase()}]`)
    lines.push(activePersona.baseInstruction)
    lines.push('')

    if (isDashboard) {
      const activeTabMeta = DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)
      lines.push(`[TARGET SCOPE: ${activeTabMeta?.label.toUpperCase() || 'GLOBAL'}]`)
      lines.push(activeTabMeta?.targetDesc || '')
      lines.push('')

      if (activeCardTab === 'global') {
        if (customInstructions.trim()) {
          lines.push('[GLOBAL DASHBOARD ANALYSIS INSTRUCTIONS]')
          lines.push(customInstructions.trim())
          lines.push('')
        }
      } else {
        const specificPrompt = cardPrompts[activeCardTab] || DEFAULT_CARD_PROMPTS[activeCardTab] || ''
        lines.push(`[SPECIFIC CARD INSTRUCTIONS: ${activeTabMeta?.label.toUpperCase()}]`)
        lines.push(specificPrompt.trim())
        lines.push('')
        if (customInstructions.trim()) {
          lines.push('[GLOBAL FALLBACK INSTRUCTIONS]')
          lines.push(customInstructions.trim())
          lines.push('')
        }
      }

      lines.push('[PROJECT WORKSPACE CONTEXT]')
      lines.push(`- Project: ${projectName}`)
      if (projectClient) lines.push(`- Client: ${projectClient}`)
      lines.push(`- Scrape Limits: max ${maxScrapePerPlatform} msgs/platform across connected platforms (Slack, Teams, WhatsApp)`)
      lines.push(`- Time Window: Last ${lookbackHours} hours`)
      lines.push('')

      lines.push('[CROSS-PLATFORM INGESTION STREAM (SAMPLE)]')
      lines.push('- [Slack #all-agentwork] Client: "Can we get an ETA on the dashboard settings update?"')
      lines.push('- [WhatsApp Web] Freelancer: "Staging build verified. Will deploy by 16:00 UTC."')
      lines.push('- [Teams #general-dev] Team: "AWS session tokens active for staging sandbox."')
      lines.push('')

      lines.push('[ANALYTICAL TASK]')
      if (activeCardTab === 'attention') {
        lines.push('Analyze the ingested platform messages above and extract urgency items: unanswered queries, blockers, and overdue replies.')
      } else if (activeCardTab === 'decisionVault') {
        lines.push('Extract confirmed decisions, approvals, and agreed milestones from the ingested messages.')
      } else if (activeCardTab === 'clientAsk') {
        lines.push('Extract pending client questions, deliverables, and requests requiring our team response.')
      } else {
        lines.push('Synthesize cross-platform project status metrics, recent timeline events, and overall project health.')
      }
    } else {
      if (customInstructions.trim()) {
        lines.push('[CUSTOM AGENT INSTRUCTIONS]')
        lines.push(customInstructions.trim())
        lines.push('')
      }

      lines.push('[PROJECT CONTEXT]')
      lines.push(`- Project: ${projectName}`)
      if (projectClient) lines.push(`- Client: ${projectClient}`)
      if (injectBlockers) lines.push('- Active Blockers: Waiting on API keys; AWS credentials pending')
      if (injectDeliverables) lines.push('- Milestones: Milestone 1 delivered; Milestone 2 in review')
      lines.push('')

      lines.push(`[RECENT CHANNEL HISTORY (last ${ingestCount} messages)]`)
      lines.push('- Client: "Can we get an ETA on the dashboard settings update?"')
      lines.push('- You: "Working on it right now, will have the build ready shortly."')
      lines.push('- Client: "Sounds great, thanks!"')
      lines.push('')

      lines.push('[TASK / INSTRUCTION]')
      lines.push('Analyze the conversation above and write a polite, context-grounded response.')
    }

    return lines.join('\n')
  }, [
    activePersona,
    isDashboard,
    activeCardTab,
    customInstructions,
    cardPrompts,
    projectName,
    projectClient,
    maxScrapePerPlatform,
    lookbackHours,
    injectBlockers,
    injectDeliverables,
    ingestCount
  ])

  if (!open) return null

  const handleSave = (): void => {
    const config: AgentPromptConfig = {
      projectId: projectName,
      agentName: effectiveAgentName,
      platform: (platform as AgentPlatformType) || 'slack',
      activePersona: selectedPersonaKey,
      customInstructions,
      ingestRecentCount: ingestCount,
      injectBlockers,
      injectDeliverables,
      cardPrompts: isDashboard ? cardPrompts : undefined,
      scrapeLimits: isDashboard
        ? {
            maxMessagesPerPlatform: maxScrapePerPlatform,
            lookbackHours,
            includeDirectMessages: true
          }
        : undefined
    }
    onSavePrompt?.(config)
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 2500)
  }

  const handleResetToDefaults = (): void => {
    if (onResetPrompt) {
      onResetPrompt()
    } else {
      setSelectedPersonaKey(isDashboard ? 'executive_briefing' : 'friendly')
      setCustomInstructions(
        isDashboard
          ? 'Synthesize cross-platform discussions into clear executive metrics. Prioritize verified client requests.'
          : 'Prioritize clear timeline updates for client inquiries. Always clarify scope before committing to new requests.'
      )
      setCardPrompts(DEFAULT_CARD_PROMPTS)
    }
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 2000)
  }

  const handleUpdateCurrentCardPrompt = (val: string): void => {
    if (activeCardTab === 'global') {
      setCustomInstructions(val)
    } else {
      setCardPrompts((prev) => ({
        ...prev,
        [activeCardTab]: val
      }))
    }
  }

  const currentEditorValue = activeCardTab === 'global' ? customInstructions : (cardPrompts[activeCardTab] ?? '')

  return (
    <div
      className="add-platform-backdrop"
      style={{ zIndex: 1200 }}
      data-testid="agent-prompt-hub-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="add-platform-panel accounts-hub-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-prompt-hub-title"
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
          borderRadius: '12px',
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
                background: isDashboard ? 'rgba(234, 179, 8, 0.15)' : 'rgba(99, 102, 241, 0.15)',
                border: `1px solid ${isDashboard ? 'rgba(234, 179, 8, 0.3)' : 'rgba(99, 102, 241, 0.3)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20
              }}
            >
              <span>{isDashboard ? '📊' : '📝'}</span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2
                  id="agent-prompt-hub-title"
                  style={{ margin: 0, fontSize: 17, fontWeight: 600, color: '#f8fafc' }}
                >
                  {isDashboard ? 'Dashboard AI Prompt & Card Customization' : 'Agent Prompt & Persona Configuration'}
                </h2>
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
                  {effectiveAgentName}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 650,
                    color: '#c084fc',
                    background: 'rgba(192, 132, 252, 0.12)',
                    border: '1px solid rgba(192, 132, 252, 0.25)',
                    padding: '2px 8px',
                    borderRadius: 4
                  }}
                >
                  {agentModel}
                </span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: '#94a3b8' }}>
                Project: <strong style={{ color: '#e2e8f0' }}>{projectName}</strong>
                {projectClient ? ` • Client: ${projectClient}` : ''} • Isolated configuration for this card
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              data-testid="reset-agent-prompt-btn"
              onClick={handleResetToDefaults}
              style={{
                fontSize: 12,
                padding: '6px 12px',
                borderRadius: 8,
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#cbd5e1',
                cursor: 'pointer',
                fontWeight: 500,
                transition: 'all 0.15s ease'
              }}
              title="Reset prompt overrides for this agent to default settings"
            >
              Reset to Defaults
            </button>

            <button
              type="button"
              data-testid="save-agent-prompt-btn"
              onClick={handleSave}
              style={{
                fontSize: 12.5,
                padding: '7px 16px',
                borderRadius: 8,
                background: savedSuccess ? '#16a34a' : '#4f46e5',
                border: 'none',
                color: '#ffffff',
                cursor: 'pointer',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease'
              }}
            >
              <span>{savedSuccess ? '✓' : '💾'}</span>
              <span>{savedSuccess ? 'Saved' : 'Save Configuration'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Prompt Hub"
              title="Close Prompt Hub"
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
          {/* Left Column: AI Personas (260px) */}
          <aside
            style={{
              width: 260,
              borderRight: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'var(--surface, #11131a)',
              padding: '16px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              overflowY: 'auto'
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 650,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                padding: '0 8px 6px'
              }}
            >
              {isDashboard ? 'Analytical Personas' : 'AI Personas'} ({personas.length})
            </div>

            {personas.map((p) => {
              const isSelected = p.key === selectedPersonaKey
              return (
                <button
                  key={p.key}
                  type="button"
                  data-testid={`persona-option-${p.key}`}
                  onClick={() => setSelectedPersonaKey(p.key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: isSelected ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                    color: isSelected ? '#60a5fa' : '#cbd5e1',
                    border: isSelected ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: isSelected ? 600 : 400,
                    textAlign: 'left',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <span style={{ fontSize: 18 }}>{p.icon}</span>
                    <div style={{ overflow: 'hidden' }}>
                      <div style={{ lineHeight: 1.2, whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{p.label}</div>
                      <div
                        style={{
                          fontSize: 10.5,
                          color: '#64748b',
                          marginTop: 3,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: 160
                        }}
                      >
                        {p.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && <span style={{ fontSize: 12, color: '#60a5fa', flexShrink: 0 }}>✓</span>}
                </button>
              )
            })}
          </aside>

          {/* Right Column: Prompts, Card Tabs & Live Preview */}
          <main
            style={{
              flex: 1,
              display: 'flex',
              minHeight: 0,
              background: 'var(--bg-page, #0b0d14)',
              overflow: 'hidden'
            }}
          >
            {/* Center Editor */}
            <div
              style={{
                flex: '1 1 55%',
                padding: '20px 24px',
                borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 16
              }}
            >
              {/* Dashboard Card Tabs */}
              {isDashboard && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 8 }}>
                    Dashboard Cards &amp; Target Modules
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {DASHBOARD_CARD_TABS.map((tab) => {
                      const isActive = activeCardTab === tab.key
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          data-testid={`card-tab-${tab.key}`}
                          onClick={() => setActiveCardTab(tab.key)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: isActive ? 600 : 400,
                            background: isActive ? 'rgba(234, 179, 8, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                            color: isActive ? '#fde047' : '#94a3b8',
                            border: `1px solid ${isActive ? 'rgba(234, 179, 8, 0.4)' : 'rgba(255, 255, 255, 0.08)'}`,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <span>{tab.icon}</span>
                          <span>{tab.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Active Card Scope / Persona Header */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 10,
                  padding: '14px 16px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 18 }}>{activePersona.icon}</span>
                  <span style={{ fontSize: 14, fontWeight: 650, color: '#f8fafc' }}>
                    {isDashboard
                      ? `${DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.label}: ${activePersona.label}`
                      : `Selected Persona: ${activePersona.label}`}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: '#94a3b8', lineHeight: 1.4 }}>
                  {isDashboard
                    ? DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.targetDesc
                    : activePersona.baseInstruction}
                </p>
              </div>

              {/* Custom Prompt Instructions Box */}
              <div>
                <label
                  htmlFor="custom-instructions-input"
                  style={{
                    display: 'block',
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#e2e8f0',
                    marginBottom: 6
                  }}
                >
                  {isDashboard && activeCardTab !== 'global'
                    ? `Custom AI Prompt for ${DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)?.label}`
                    : 'Custom Instructions & Business Rules'}
                </label>
                <textarea
                  id="custom-instructions-input"
                  data-testid="custom-instructions-input"
                  rows={4}
                  value={currentEditorValue}
                  onChange={(e) => handleUpdateCurrentCardPrompt(e.target.value)}
                  placeholder={
                    isDashboard
                      ? 'E.g. Flag any unanswered question older than 2 hours. Do not mark items without verified commits...'
                      : 'E.g. Always thank the client, clarify milestone criteria before approving deliverables...'
                  }
                  style={{
                    width: '100%',
                    background: '#090b10',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: 8,
                    padding: '10px 12px',
                    color: '#f8fafc',
                    fontSize: 12.5,
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    outline: 'none'
                  }}
                />
              </div>

              {/* Scrape / Context Limits */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 10,
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                  {isDashboard ? 'Cross-Platform Scraping Limitations' : 'Context Ingestion & RAG Settings'}
                </div>

                {isDashboard ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 11.5, color: '#cbd5e1', marginBottom: 4 }}>
                        Max Messages Scraped / Platform: <strong>{maxScrapePerPlatform}</strong>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        step={5}
                        value={maxScrapePerPlatform}
                        onChange={(e) => setMaxScrapePerPlatform(Number(e.target.value))}
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div>
                      <div style={{ fontSize: 11.5, color: '#cbd5e1', marginBottom: 4 }}>
                        Scraping Lookback: <strong>{lookbackHours} hours</strong>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={72}
                        step={6}
                        value={lookbackHours}
                        onChange={(e) => setLookbackHours(Number(e.target.value))}
                        style={{ width: '100%' }}
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: 12, color: '#cbd5e1' }}>Recent Channel Messages to Ingest</span>
                      <span style={{ fontSize: 12, fontWeight: 650, color: '#60a5fa' }}>{ingestCount} msgs</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={40}
                      step={5}
                      value={ingestCount}
                      onChange={(e) => setIngestCount(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                    <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#94a3b8', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={injectBlockers}
                          onChange={(e) => setInjectBlockers(e.target.checked)}
                        />
                        Inject Active Blockers
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#94a3b8', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={injectDeliverables}
                          onChange={(e) => setInjectDeliverables(e.target.checked)}
                        />
                        Inject Milestone Deliverables
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Side: Live Assembled Prompt Preview */}
            <div
              style={{
                flex: '1 1 45%',
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                background: '#07090e',
                overflow: 'hidden'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                  Live Assembled Prompt Preview
                </span>
                <span
                  style={{
                    fontSize: 10,
                    color: '#60a5fa',
                    background: 'rgba(59, 130, 246, 0.1)',
                    padding: '2px 6px',
                    borderRadius: 4
                  }}
                >
                  Dynamic
                </span>
              </div>
              <pre
                style={{
                  margin: 0,
                  flex: 1,
                  background: '#040608',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 8,
                  padding: '12px 14px',
                  fontSize: 11.5,
                  lineHeight: 1.5,
                  color: '#a5b4fc',
                  fontFamily: 'monospace',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  overflowY: 'auto'
                }}
              >
                {assembledPrompt}
              </pre>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
