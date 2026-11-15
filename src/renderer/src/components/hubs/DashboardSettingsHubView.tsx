import React, { useState, useMemo, useEffect } from 'react'
import type {
  DashboardProject,
  ProjectDashboardRules,
  DashboardRuleSetting
} from '../../../../shared/dashboard-contract'

export interface DashboardSettingsHubViewProps {
  open?: boolean
  onClose: () => void
  projects: DashboardProject[]
  activeProject?: DashboardProject | null
  onToggleCardVisibility?: (projectId: string, hide: boolean) => void
  onUpdateProjectRules?: (projectId: string, rules: Partial<ProjectDashboardRules>) => void
  onResetProjectRules?: (projectId: string) => void
}

type SettingsCategory = 'cards' | 'chats' | 'agents' | 'rules'

interface RuleControlProps {
  value: DashboardRuleSetting
  onChange: (val: DashboardRuleSetting) => void
  testId?: string
}

const RuleControl: React.FC<RuleControlProps> = ({ value, onChange, testId }) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        background: '#0a0c12',
        border: '1px solid rgba(255, 255, 255, 0.09)',
        borderRadius: '8px',
        padding: '3px',
        gap: '3px',
        flexShrink: 0
      }}
    >
      <button
        type="button"
        onClick={() => onChange('inherit')}
        style={{
          padding: '5px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: value === 'inherit' ? 600 : 400,
          background: value === 'inherit' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
          color: value === 'inherit' ? '#f8fafc' : '#94a3b8',
          border: 'none',
          cursor: 'pointer',
          transition: 'all 0.12s ease'
        }}
      >
        Inherit
      </button>
      <button
        type="button"
        data-testid={testId ? `${testId}-show` : undefined}
        onClick={() => onChange('on')}
        style={{
          padding: '5px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: value === 'on' ? 600 : 400,
          background: value === 'on' ? 'rgba(74, 222, 128, 0.2)' : 'transparent',
          color: value === 'on' ? '#4ade80' : '#94a3b8',
          border: value === 'on' ? '1px solid rgba(74, 222, 128, 0.35)' : '1px solid transparent',
          cursor: 'pointer',
          transition: 'all 0.12s ease'
        }}
      >
        Show
      </button>
      <button
        type="button"
        data-testid={testId ? `${testId}-hide` : undefined}
        onClick={() => onChange('off')}
        style={{
          padding: '5px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: value === 'off' ? 600 : 400,
          background: value === 'off' ? 'rgba(239, 68, 68, 0.2)' : 'transparent',
          color: value === 'off' ? '#f87171' : '#94a3b8',
          border: value === 'off' ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid transparent',
          cursor: 'pointer',
          transition: 'all 0.12s ease'
        }}
      >
        Hide
      </button>
    </div>
  )
}

export const DashboardSettingsHubView: React.FC<DashboardSettingsHubViewProps> = ({
  open = true,
  onClose,
  projects,
  activeProject,
  onToggleCardVisibility,
  onUpdateProjectRules,
  onResetProjectRules
}) => {
  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('cards')

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Strictly scoped to the currently active project dashboard
  const currentProject = useMemo(() => {
    return activeProject || projects[0] || null
  }, [activeProject, projects])

  if (!open) return null

  const isCurrentHidden = Boolean(currentProject?.dashboardRules?.hideFromDashboard)

  const handleToggleCurrentVisibility = (): void => {
    if (!currentProject) return
    const nextHidden = !isCurrentHidden
    onToggleCardVisibility?.(currentProject.id, nextHidden)
  }

  const handleUpdatePlatformRule = (
    platform: 'slack' | 'teams' | 'whatsapp',
    setting: DashboardRuleSetting
  ): void => {
    if (!currentProject) return
    const currentRules = currentProject.dashboardRules || {}
    const nextPlatforms = { ...(currentRules.platforms || {}), [platform]: setting }
    onUpdateProjectRules?.(currentProject.id, {
      ...currentRules,
      platforms: nextPlatforms
    })
  }

  const handleUpdateComponentCardRule = (
    cardKey: 'agentControl' | 'activityFeed' | 'attention' | 'decisionVault' | 'clientAsk',
    setting: DashboardRuleSetting
  ): void => {
    if (!currentProject) return
    const currentRules = currentProject.dashboardRules || {}
    const nextCards = { ...(currentRules.cards || {}), [cardKey]: setting }
    onUpdateProjectRules?.(currentProject.id, {
      ...currentRules,
      cards: nextCards
    })
  }

  return (
    <div
      className="add-platform-backdrop"
      style={{ zIndex: 1200 }}
      data-testid="dashboard-settings-hub-view"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className="add-platform-panel accounts-hub-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-settings-title"
        style={{
          width: 'min(1180px, 96vw)',
          height: 'min(86vh, 760px)',
          maxHeight: 'min(86vh, 760px)',
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#f8fafc',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(245, 158, 11, 0.15)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px'
              }}
            >
              <span>📁</span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2
                  id="dashboard-settings-title"
                  style={{ margin: 0, fontSize: '17px', fontWeight: 600, color: '#f8fafc' }}
                >
                  {currentProject?.name || currentProject?.teamName || 'Dashboard Settings'}
                </h2>
                {currentProject?.clientName && (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 650,
                      color: '#60a5fa',
                      background: 'rgba(59, 130, 246, 0.15)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                      padding: '2px 8px',
                      borderRadius: '4px'
                    }}
                  >
                    {currentProject.clientName}
                  </span>
                )}
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 650,
                    color: '#4ade80',
                    background: 'rgba(74, 222, 128, 0.12)',
                    border: '1px solid rgba(74, 222, 128, 0.25)',
                    padding: '2px 8px',
                    borderRadius: '4px'
                  }}
                >
                  Dashboard Settings
                </span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                Configure visible cards, chat activity streams, and autonomous agents for this dashboard
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {currentProject?.dashboardRules && (
              <button
                type="button"
                onClick={() => onResetProjectRules?.(currentProject.id)}
                style={{
                  fontSize: '12px',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#cbd5e1',
                  cursor: 'pointer',
                  fontWeight: 500,
                  transition: 'all 0.15s ease'
                }}
                title="Reset dashboard overrides to global defaults"
              >
                Reset to Defaults
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Dashboard Settings"
              title="Close Dashboard Settings"
              style={{
                fontSize: '13px',
                padding: '6px 14px',
                borderRadius: '8px',
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#94a3b8',
                cursor: 'pointer',
                fontWeight: 500,
                transition: 'all 0.15s ease'
              }}
            >
              ✕ Close
            </button>
          </div>
        </header>

        {/* Modal Body: Left Categorized Sidebar + Right Options Panel */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Inner Sidebar: Categories */}
          <aside
            style={{
              width: '260px',
              borderRight: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'var(--surface, #11131a)',
              padding: '16px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              overflowY: 'auto'
            }}
          >
            <div
              style={{
                fontSize: '11px',
                fontWeight: 650,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                padding: '0 8px 6px'
              }}
            >
              Settings Categories
            </div>

            {/* 1. Cards */}
            <button
              type="button"
              data-testid="category-tab-cards"
              onClick={() => setActiveCategory('cards')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: '8px',
                background: activeCategory === 'cards' ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                color: activeCategory === 'cards' ? '#60a5fa' : '#cbd5e1',
                border: activeCategory === 'cards' ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: activeCategory === 'cards' ? 600 : 400,
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>📁</span>
                <div>
                  <div style={{ lineHeight: 1.2 }}>Dashboard Cards</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    Metrics, Alerts, Vault
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontSize: '10px',
                  color: activeCategory === 'cards' ? '#60a5fa' : '#64748b',
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '2px 6px',
                  borderRadius: '4px'
                }}
              >
                4 Cards
              </span>
            </button>

            {/* 2. Chats */}
            <button
              type="button"
              data-testid="category-tab-chats"
              onClick={() => setActiveCategory('chats')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: '8px',
                background: activeCategory === 'chats' ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                color: activeCategory === 'chats' ? '#60a5fa' : '#cbd5e1',
                border: activeCategory === 'chats' ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: activeCategory === 'chats' ? 600 : 400,
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>💬</span>
                <div>
                  <div style={{ lineHeight: 1.2 }}>Chats &amp; Streams</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    Slack, Teams, WhatsApp
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontSize: '10px',
                  color: activeCategory === 'chats' ? '#60a5fa' : '#64748b',
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '2px 6px',
                  borderRadius: '4px'
                }}
              >
                3 Feeds
              </span>
            </button>

            {/* 3. Agents */}
            <button
              type="button"
              data-testid="category-tab-agents"
              onClick={() => setActiveCategory('agents')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: '8px',
                background: activeCategory === 'agents' ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                color: activeCategory === 'agents' ? '#60a5fa' : '#cbd5e1',
                border: activeCategory === 'agents' ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: activeCategory === 'agents' ? 600 : 400,
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>🤖</span>
                <div>
                  <div style={{ lineHeight: 1.2 }}>Copilots &amp; Agents</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    Cockpit, Digest, Drafts
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontSize: '10px',
                  color: activeCategory === 'agents' ? '#60a5fa' : '#64748b',
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '2px 6px',
                  borderRadius: '4px'
                }}
              >
                3 Agents
              </span>
            </button>

            {/* 4. Rules */}
            <button
              type="button"
              data-testid="category-tab-rules"
              onClick={() => setActiveCategory('rules')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: '8px',
                background: activeCategory === 'rules' ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                color: activeCategory === 'rules' ? '#60a5fa' : '#cbd5e1',
                border: activeCategory === 'rules' ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: activeCategory === 'rules' ? 600 : 400,
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>⚙️</span>
                <div>
                  <div style={{ lineHeight: 1.2 }}>General Rules</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    Card Visibility &amp; Sync
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontSize: '10px',
                  color: activeCategory === 'rules' ? '#60a5fa' : '#64748b',
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '2px 6px',
                  borderRadius: '4px'
                }}
              >
                Global
              </span>
            </button>
          </aside>

          {/* Right Panel: Content for Selected Category */}
          <main
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px 32px',
              background: 'var(--bg-page, #0b0d14)',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px'
            }}
          >
            {!currentProject ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: '300px',
                  color: '#64748b',
                  fontSize: '14px'
                }}
              >
                No active project dashboard selected.
              </div>
            ) : (
              <>
                {/* CATEGORY 1: CARDS */}
                {activeCategory === 'cards' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <header>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '16px',
                          fontWeight: 600,
                          color: '#f8fafc',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <span>📁</span> Dashboard Cards &amp; Modules
                      </h3>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                        Choose which analytical cards and modules render on this dashboard view.
                      </p>
                    </header>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {/* Activity Stream Feed */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div>
                          <h4
                            style={{
                              margin: 0,
                              fontSize: '14px',
                              fontWeight: 600,
                              color: '#f8fafc',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}
                          >
                            <span>📜</span> Activity Stream &amp; Timeline Feed
                          </h4>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                            Displays real-time platform events, messages, and timeline updates.
                          </p>
                        </div>
                        <RuleControl
                          value={currentProject.dashboardRules?.cards?.activityFeed ?? 'inherit'}
                          onChange={(val) => handleUpdateComponentCardRule('activityFeed', val)}
                          testId="card-rule-activityFeed"
                        />
                      </div>

                      {/* Attention & Blockers */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div>
                          <h4
                            style={{
                              margin: 0,
                              fontSize: '14px',
                              fontWeight: 600,
                              color: '#f8fafc',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}
                          >
                            <span>⚠️</span> Attention &amp; Urgent Blockers
                          </h4>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                            Highlights urgent client questions, blockers, and overdue replies.
                          </p>
                        </div>
                        <RuleControl
                          value={currentProject.dashboardRules?.cards?.attention ?? 'inherit'}
                          onChange={(val) => handleUpdateComponentCardRule('attention', val)}
                          testId="card-rule-attention"
                        />
                      </div>

                      {/* Decision Vault */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div>
                          <h4
                            style={{
                              margin: 0,
                              fontSize: '14px',
                              fontWeight: 600,
                              color: '#f8fafc',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}
                          >
                            <span>💎</span> Decision Vault &amp; Milestones
                          </h4>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                            Logs confirmed agreements, client sign-offs, and critical decisions.
                          </p>
                        </div>
                        <RuleControl
                          value={currentProject.dashboardRules?.cards?.decisionVault ?? 'inherit'}
                          onChange={(val) => handleUpdateComponentCardRule('decisionVault', val)}
                          testId="card-rule-decisionVault"
                        />
                      </div>

                      {/* Client Ask */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div>
                          <h4
                            style={{
                              margin: 0,
                              fontSize: '14px',
                              fontWeight: 600,
                              color: '#f8fafc',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}
                          >
                            <span>📬</span> Client Inquiries &amp; Tasks
                          </h4>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                            Tracks pending client requests, deliverables, and outstanding queries.
                          </p>
                        </div>
                        <RuleControl
                          value={currentProject.dashboardRules?.cards?.clientAsk ?? 'inherit'}
                          onChange={(val) => handleUpdateComponentCardRule('clientAsk', val)}
                          testId="card-rule-clientAsk"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* CATEGORY 2: CHATS & STREAMS */}
                {activeCategory === 'chats' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <header>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '16px',
                          fontWeight: 600,
                          color: '#f8fafc',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <span>💬</span> Chat Activity Streams
                      </h3>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                        Control which connected platform chat feeds stream into this dashboard.
                      </p>
                    </header>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {/* Slack */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              background: 'rgba(74, 21, 75, 0.25)',
                              border: '1px solid rgba(74, 21, 75, 0.5)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '16px'
                            }}
                          >
                            <span>💬</span>
                          </div>
                          <div>
                            <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>
                              Slack Stream Ingestion
                            </h4>
                            <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                              Stream messages, threads, and alerts from connected Slack channels.
                            </p>
                          </div>
                        </div>
                        <RuleControl
                          value={currentProject.dashboardRules?.platforms?.slack ?? 'inherit'}
                          onChange={(val) => handleUpdatePlatformRule('slack', val)}
                          testId="platform-rule-slack"
                        />
                      </div>

                      {/* Microsoft Teams */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              background: 'rgba(70, 78, 184, 0.25)',
                              border: '1px solid rgba(70, 78, 184, 0.5)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '16px'
                            }}
                          >
                            <span>👥</span>
                          </div>
                          <div>
                            <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>
                              Microsoft Teams Ingestion
                            </h4>
                            <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                              Stream team announcements, group chats, and direct messages.
                            </p>
                          </div>
                        </div>
                        <RuleControl
                          value={currentProject.dashboardRules?.platforms?.teams ?? 'inherit'}
                          onChange={(val) => handleUpdatePlatformRule('teams', val)}
                          testId="platform-rule-teams"
                        />
                      </div>

                      {/* WhatsApp Web */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              background: 'rgba(37, 211, 102, 0.25)',
                              border: '1px solid rgba(37, 211, 102, 0.5)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '16px'
                            }}
                          >
                            <span>📱</span>
                          </div>
                          <div>
                            <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>
                              WhatsApp Web Ingestion
                            </h4>
                            <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                              Stream client WhatsApp group messages, media notifications, and chats.
                            </p>
                          </div>
                        </div>
                        <RuleControl
                          value={currentProject.dashboardRules?.platforms?.whatsapp ?? 'inherit'}
                          onChange={(val) => handleUpdatePlatformRule('whatsapp', val)}
                          testId="platform-rule-whatsapp"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* CATEGORY 3: COPILOTS & AGENTS */}
                {activeCategory === 'agents' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <header>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '16px',
                          fontWeight: 600,
                          color: '#f8fafc',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <span>🤖</span> Copilots &amp; Autonomous Agents
                      </h3>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                        Configure autonomous execution controls, digests, and drafting assistants.
                      </p>
                    </header>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {/* Autonomous Cockpit */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div>
                          <h4
                            style={{
                              margin: 0,
                              fontSize: '14px',
                              fontWeight: 600,
                              color: '#f8fafc',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}
                          >
                            <span>🤖</span> Autonomous Agent Cockpit
                          </h4>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                            Display autonomous agent status, execution controls, and real-time logs.
                          </p>
                        </div>
                        <RuleControl
                          value={currentProject.dashboardRules?.cards?.agentControl ?? 'inherit'}
                          onChange={(val) => handleUpdateComponentCardRule('agentControl', val)}
                          testId="card-rule-agentControl"
                        />
                      </div>

                      {/* Supervisor Proactive Digest */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div>
                          <h4
                            style={{
                              margin: 0,
                              fontSize: '14px',
                              fontWeight: 600,
                              color: '#f8fafc',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}
                          >
                            <span>🧠</span> Supervisor AI Digest
                          </h4>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                            Synthesize daily communication threads into actionable executive summaries.
                          </p>
                        </div>
                        <div
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            background: 'rgba(74, 222, 128, 0.12)',
                            border: '1px solid rgba(74, 222, 128, 0.25)',
                            color: '#4ade80',
                            fontSize: '12px',
                            fontWeight: 600
                          }}
                        >
                          Active Copilot
                        </div>
                      </div>

                      {/* Draft Copilot */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div>
                          <h4
                            style={{
                              margin: 0,
                              fontSize: '14px',
                              fontWeight: 600,
                              color: '#f8fafc',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}
                          >
                            <span>✍️</span> Response Drafting Assistant
                          </h4>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                            Proactively generate client-ready reply drafts based on project context.
                          </p>
                        </div>
                        <div
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            background: 'rgba(59, 130, 246, 0.15)',
                            border: '1px solid rgba(59, 130, 246, 0.3)',
                            color: '#60a5fa',
                            fontSize: '12px',
                            fontWeight: 600
                          }}
                        >
                          Enabled
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* CATEGORY 4: GENERAL RULES */}
                {activeCategory === 'rules' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <header>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '16px',
                          fontWeight: 600,
                          color: '#f8fafc',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <span>⚙️</span> General Rules &amp; Master Visibility
                      </h3>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                        Control master card visibility in the dashboard grid and reset overrides.
                      </p>
                    </header>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {/* Master Card Visibility */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '18px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>
                              {isCurrentHidden ? 'Card Hidden on Dashboard' : 'Card Visible on Dashboard'}
                            </h4>
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 650,
                                color: isCurrentHidden ? '#f87171' : '#4ade80',
                                background: isCurrentHidden ? 'rgba(239, 68, 68, 0.12)' : 'rgba(74, 222, 128, 0.12)',
                                border: isCurrentHidden
                                  ? '1px solid rgba(239, 68, 68, 0.25)'
                                  : '1px solid rgba(74, 222, 128, 0.25)',
                                padding: '2px 8px',
                                borderRadius: '4px'
                              }}
                            >
                              {isCurrentHidden ? 'Excluded' : 'Displayed'}
                            </span>
                          </div>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                            {isCurrentHidden
                              ? 'This card is currently excluded from the main dashboard grid.'
                              : 'This card is actively displayed in the project dashboard grid.'}
                          </p>
                        </div>

                        {/* Big iOS-style Toggle */}
                        <button
                          type="button"
                          data-testid={`toggle-card-visibility-${currentProject.id}`}
                          onClick={handleToggleCurrentVisibility}
                          aria-label="Toggle Card Visibility on Dashboard"
                          style={{
                            width: '48px',
                            height: '26px',
                            borderRadius: '13px',
                            background: !isCurrentHidden ? '#16a34a' : '#334155',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '3px',
                            display: 'flex',
                            alignItems: 'center',
                            transition: 'background 0.2s ease',
                            flexShrink: 0
                          }}
                        >
                          <div
                            style={{
                              width: '20px',
                              height: '20px',
                              borderRadius: '50%',
                              background: '#ffffff',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                              transform: !isCurrentHidden ? 'translateX(22px)' : 'translateX(0)',
                              transition: 'transform 0.2s ease'
                            }}
                          />
                        </button>
                      </div>

                      {/* Reset Rules */}
                      <div
                        style={{
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '10px',
                          padding: '18px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px'
                        }}
                      >
                        <div>
                          <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>
                            Reset Rules to Global Defaults
                          </h4>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                            Revert all platform and card overrides for this project to follow global workspace defaults.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onResetProjectRules?.(currentProject.id)}
                          style={{
                            fontSize: '12px',
                            padding: '7px 16px',
                            borderRadius: '8px',
                            background: 'rgba(255, 255, 255, 0.06)',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            color: '#cbd5e1',
                            cursor: 'pointer',
                            fontWeight: 500,
                            flexShrink: 0,
                            transition: 'all 0.15s ease'
                          }}
                        >
                          Reset Card to Global
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
