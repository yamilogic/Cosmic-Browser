import React, { useState, useMemo, useEffect } from 'react'
import type { AgentPlatformType, AgentPromptConfig } from '../../../../shared/agent-audit-types'

export interface AgentPromptHubModalProps {
  open: boolean
  onClose: () => void
  projectName?: string
  projectClient?: string
  platform?: string
  agentName?: string
  agentModel?: string
  onSavePrompt?: (config: AgentPromptConfig) => void
}

interface PersonaOption {
  key: string
  label: string
  icon: string
  description: string
  baseInstruction: string
}

const PERSONAS: PersonaOption[] = [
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

export const AgentPromptHubModal: React.FC<AgentPromptHubModalProps> = ({
  open,
  onClose,
  projectName = 'Active Project',
  projectClient,
  platform = 'slack',
  agentName = 'Slack Agent',
  agentModel = 'Nemotron 3.5',
  onSavePrompt
}) => {
  const [selectedPersonaKey, setSelectedPersonaKey] = useState<string>('friendly')
  const [customInstructions, setCustomInstructions] = useState<string>(
    'Prioritize clear timeline updates for client inquiries. Always clarify scope before committing to new requests.'
  )
  const [ingestCount, setIngestCount] = useState<number>(20)
  const [injectBlockers, setInjectBlockers] = useState<boolean>(true)
  const [injectDeliverables, setInjectDeliverables] = useState<boolean>(true)
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const activePersona = useMemo(() => {
    return PERSONAS.find((p) => p.key === selectedPersonaKey) || PERSONAS[0]
  }, [selectedPersonaKey])

  // Live Assembled Prompt Preview
  const assembledPrompt = useMemo(() => {
    const lines: string[] = []
    lines.push(`[ROLE & TONE: ${activePersona.label.toUpperCase()}]`)
    lines.push(activePersona.baseInstruction)
    lines.push('')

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

    return lines.join('\n')
  }, [activePersona, customInstructions, projectName, projectClient, injectBlockers, injectDeliverables, ingestCount])

  if (!open) return null

  const handleSave = (): void => {
    const config: AgentPromptConfig = {
      projectId: projectName,
      agentName,
      platform: (platform as AgentPlatformType) || 'slack',
      activePersona: selectedPersonaKey,
      customInstructions,
      ingestRecentCount: ingestCount,
      injectBlockers,
      injectDeliverables
    }
    onSavePrompt?.(config)
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 2500)
  }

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
                background: 'rgba(99, 102, 241, 0.15)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20
              }}
            >
              <span>📝</span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2
                  id="agent-prompt-hub-title"
                  style={{ margin: 0, fontSize: 17, fontWeight: 600, color: '#f8fafc' }}
                >
                  Agent Prompt &amp; Persona Configuration
                </h2>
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
                  {agentName}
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
                {projectClient ? ` • Client: ${projectClient}` : ''} • Customize system prompts &amp; RAG history context
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
              <span>{savedSuccess ? 'Saved Successfully!' : 'Save Prompt & Persona'}</span>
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

        {/* 3-Column Split Body */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Column 1: Persona Selector Rail (260px) */}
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
              AI Personas ({PERSONAS.length})
            </div>

            {PERSONAS.map((p) => {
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
                      <div style={{ lineHeight: 1.2, whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                        {p.label}
                      </div>
                      <div
                        style={{
                          fontSize: 10.5,
                          color: '#64748b',
                          marginTop: 2,
                          whiteSpace: 'nowrap',
                          textOverflow: 'ellipsis',
                          overflow: 'hidden'
                        }}
                      >
                        {p.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 700,
                        color: '#4ade80',
                        background: 'rgba(74, 222, 128, 0.15)',
                        padding: '2px 5px',
                        borderRadius: 4
                      }}
                    >
                      Active
                    </span>
                  )}
                </button>
              )
            })}
          </aside>

          {/* Column 2: Prompt Configuration Editor */}
          <div
            style={{
              flex: 1.2,
              borderRight: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'var(--bg-page, #0b0d14)',
              padding: '20px 24px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 18
            }}
          >
            {/* Active Persona Banner */}
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 10,
                padding: '16px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 24 }}>{activePersona.icon}</span>
                <div>
                  <h4 style={{ margin: 0, fontSize: 15, fontWeight: 650, color: '#f8fafc' }}>
                    {activePersona.label} Persona
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#94a3b8' }}>
                    {activePersona.description}
                  </p>
                </div>
              </div>
              <div
                style={{
                  marginTop: 12,
                  padding: '10px 14px',
                  background: '#090b10',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 8,
                  fontSize: 12,
                  color: '#cbd5e1',
                  lineHeight: 1.45,
                  fontStyle: 'italic'
                }}
              >
                &ldquo;{activePersona.baseInstruction}&rdquo;
              </div>
            </div>

            {/* Custom Instructions Field */}
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 10,
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <label
                htmlFor="custom-instructions-input"
                style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc' }}
              >
                Custom Project &amp; Agent Rules
              </label>
              <p style={{ margin: 0, fontSize: 11.5, color: '#94a3b8' }}>
                Add guidelines, forbidden topics, response formatting, or client preferences:
              </p>
              <textarea
                id="custom-instructions-input"
                data-testid="custom-instructions-input"
                rows={4}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="E.g. Always thank the client, clarify milestone criteria before approving deliverables..."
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

            {/* Context & RAG Ingestion Controls */}
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 10,
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}
            >
              <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#f8fafc' }}>
                Context Ingestion &amp; RAG Parameters
              </h4>

              {/* Message history count */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 12.5, color: '#e2e8f0', fontWeight: 500 }}>
                    Channel History Window
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>
                    Messages retrieved before reply generation
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[10, 15, 20, 25].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setIngestCount(cnt)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        fontSize: 11.5,
                        fontWeight: ingestCount === cnt ? 600 : 400,
                        background: ingestCount === cnt ? '#4f46e5' : '#1e2230',
                        color: ingestCount === cnt ? '#fff' : '#94a3b8',
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      {cnt} msgs
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: 12.5, color: '#e2e8f0' }}>Inject Project Blockers</span>
                <input
                  type="checkbox"
                  checked={injectBlockers}
                  onChange={(e) => setInjectBlockers(e.target.checked)}
                  style={{ cursor: 'pointer' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: 12.5, color: '#e2e8f0' }}>Inject Milestone Deliverables</span>
                <input
                  type="checkbox"
                  checked={injectDeliverables}
                  onChange={(e) => setInjectDeliverables(e.target.checked)}
                  style={{ cursor: 'pointer' }}
                />
              </div>
            </div>
          </div>

          {/* Column 3: Live Assembled Prompt Preview (380px) */}
          <div
            style={{
              flex: 1,
              background: '#090b10',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Assembled Prompt Preview
              </span>
              <span style={{ fontSize: 10, color: '#4ade80', background: 'rgba(74, 222, 128, 0.1)', padding: '2px 6px', borderRadius: 4 }}>
                Live Model View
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
        </div>
      </div>
    </div>
  )
}
