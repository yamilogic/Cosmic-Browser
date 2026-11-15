import React, { useState, useRef, useCallback, useEffect } from 'react'
import { formatShortModelName } from '../../components/dashboard/AgentChatPanel'

export interface RightTabActionSidebarProps {
  open: boolean
  onClose: () => void
  onToggleOpen?: () => void
  currentUrl?: string
  activeTabTitle?: string
  platformControl?: {
    platform: string
    label: string
    onClick: () => void
  } | null
  onReauthenticate?: () => void
  companyName?: string | null
  profileName?: string | null
  projectName?: string | null
  projectClient?: string | null
  projectDescription?: string | null
  platform?: string | null
  connectionStatus?: string | null
  cardType?: string | null
  initialWidth?: number
  onWidthChange?: (width: number) => void

  // Agent & Split View integration
  agentName?: string | null
  agentModel?: string | null
  agentWriteEnabled?: boolean
  isSplitMode?: boolean
  onToggleSplitView?: () => void
  defaultView?: 'tab' | 'agent'
  isDashboard?: boolean
  onOpenDashboardSettings?: () => void
  onOpenDashboardEdit?: () => void
  onOpenProjectSettings?: () => void
  onOpenAgentPrompt?: () => void
  onOpenAgentWorking?: () => void
  onOpenProjectObservability?: () => void
  onOpenTabObservability?: (initialTab?: 'apis' | 'storage' | 'security', scope?: 'tab' | 'project') => void
}

export const RightTabActionSidebar: React.FC<RightTabActionSidebarProps> = ({
  open,
  onClose,
  onToggleOpen,
  currentUrl,
  activeTabTitle,
  platformControl,
  onReauthenticate,
  companyName,
  profileName,
  projectName,
  projectClient,
  projectDescription,
  platform,
  connectionStatus = 'Connected',
  cardType,
  initialWidth = 330,
  onWidthChange,
  agentName,
  agentModel,
  agentWriteEnabled = true,
  isSplitMode: _isSplitMode = false,
  onToggleSplitView: _onToggleSplitView,
  defaultView = 'tab',
  isDashboard = false,
  onOpenDashboardSettings,
  onOpenDashboardEdit,
  onOpenProjectSettings,
  onOpenAgentPrompt,
  onOpenAgentWorking,
  onOpenProjectObservability,
  onOpenTabObservability
}) => {
  const [width, setWidth] = useState(initialWidth)
  const [activeView, setActiveView] = useState<'tab' | 'agent'>(defaultView)

  const triggerTabObservability = (tab: 'apis' | 'storage' | 'security') => {
    onOpenTabObservability?.(tab, 'tab')
  }

  useEffect(() => {
    setActiveView(defaultView)
  }, [defaultView])

  const isDragging = useRef(false)
  const startX = useRef(0)
  const startWidth = useRef(initialWidth)

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault()
    isDragging.current = true
    startX.current = e.clientX
    startWidth.current = width

    const handlePointerMove = (ev: PointerEvent) => {
      if (!isDragging.current) return
      const delta = startX.current - ev.clientX
      const newWidth = Math.max(260, Math.min(640, startWidth.current + delta))
      setWidth(newWidth)
      onWidthChange?.(newWidth)
    }

    const handlePointerUp = () => {
      isDragging.current = false
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
  }, [width, onWidthChange])

  const domain = currentUrl ? currentUrl.replace(/^https?:\/\//i, '').split('/')[0] : ''
  const resolvedPlatform = (platform || (isDashboard ? 'dashboard' : 'web')).toLowerCase()
  const platformLabel = isDashboard
    ? 'Dashboard Analytics'
    : resolvedPlatform === 'teams'
      ? 'Teams'
      : resolvedPlatform === 'whatsapp'
        ? 'WhatsApp'
        : resolvedPlatform === 'slack'
          ? 'Slack'
          : 'Web Platform'
  const platformIcon = isDashboard
    ? '📊'
    : resolvedPlatform === 'teams'
      ? '👥'
      : resolvedPlatform === 'whatsapp'
        ? '📱'
        : resolvedPlatform === 'slack'
          ? '⚡'
          : '🌐'
  const resolvedAgentTitle = agentName || (isDashboard ? 'Dashboard Analytical Copilot' : `${platformLabel} Agent`)
  const resolvedShortModel = formatShortModelName(agentModel || 'nvidia/nemotron-3.5')

  const actionBtnStyle = (bg: string, border: string): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    padding: '12px 14px',
    background: bg,
    border: `1px solid ${border}`,
    borderRadius: 8,
    cursor: 'pointer',
    textAlign: 'left',
    color: '#f8fafc',
    transition: 'all 0.15s ease'
  })

  const railBtnStyle: React.CSSProperties = {
    width: 32,
    height: 32,
    borderRadius: 8,
    background: 'transparent',
    border: '1px solid transparent',
    color: '#94a3b8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    fontSize: 16
  }

  const infoBoxStyle: React.CSSProperties = {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    borderRadius: 6,
    padding: '8px 10px'
  }

  const headerBtnStyle: React.CSSProperties = {
    background: 'transparent',
    border: 'none',
    color: '#94a3b8',
    cursor: 'pointer',
    padding: '4px 6px',
    borderRadius: 4,
    fontSize: 14,
    lineHeight: 1
  }

  const agentBtnBaseStyle: React.CSSProperties = {
    width: '100%',
    padding: '9px 14px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 12.5,
    fontWeight: 650,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    transition: 'all 0.15s ease'
  }

  const footerBtnStyle = (bg: string, border: string): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    padding: '9px 12px',
    background: bg,
    border: `1px solid ${border}`,
    borderRadius: 8,
    cursor: 'pointer',
    textAlign: 'left',
    color: '#f8fafc',
    transition: 'all 0.15s ease'
  })

  // Collapsed Mode: 44px Slim Vertical Rail (Symmetrical to Left Sidebar Rail)
  if (!open) {
    return (
      <aside
        className="right-tab-action-sidebar is-collapsed"
        style={{
          width: 44,
          minWidth: 44,
          maxWidth: 44,
          height: '100%',
          background: '#16171d',
          borderLeft: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '10px 0',
          gap: 8,
          position: 'relative',
          zIndex: 20,
          userSelect: 'none',
          flexShrink: 0
        }}
        aria-label="Tab Actions and Agent Sidebar (Collapsed)"
      >
        {/* Button 1: Current Tab */}
        <button
          type="button"
          className="right-rail-icon-btn"
          data-testid="right-rail-tab-btn"
          onClick={() => {
            setActiveView('tab')
            onToggleOpen?.()
          }}
          title={`Current Tab: ${activeTabTitle || 'Platform Webview'} (Click to open Tab Tools)`}
          aria-label="Open Current Tab tools"
          style={railBtnStyle}
        >
          <span>{platformIcon}</span>
        </button>

        {/* Button 2: Current Agent */}
        <button
          type="button"
          className="right-rail-icon-btn"
          data-testid="right-rail-agent-btn"
          onClick={() => {
            setActiveView('agent')
            onToggleOpen?.()
          }}
          title={`Current Agent: ${resolvedAgentTitle} · ${projectName || 'Project'} (Click to view Agent Info)`}
          aria-label="Open Current Agent info"
          style={railBtnStyle}
        >
          <span>🤖</span>
        </button>

        {/* Button 3 (Dashboard Only): Dashboard Edit */}
        {isDashboard && (onOpenDashboardEdit || onOpenDashboardSettings) && (
          <button
            type="button"
            className="right-rail-icon-btn right-rail-dashboard-edit-btn"
            data-testid="right-rail-dashboard-edit-btn"
            onClick={onOpenDashboardEdit || onOpenDashboardSettings}
            title="Dashboard Edit: Manage visible cards & rule overrides"
            aria-label="Open Dashboard Edit"
            style={railBtnStyle}
          >
            <span>🎛️</span>
          </button>
        )}

        {/* Bottom Symmetrical Group: Project Observability & Project Settings (On ALL Tabs) */}
        <div
          style={{
            marginTop: 'auto',
            paddingTop: 8,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8
          }}
        >
          {(onOpenProjectObservability || onOpenTabObservability) && (
            <button
              type="button"
              className="right-rail-icon-btn right-rail-observability-btn"
              data-testid="right-rail-observability-btn"
              onClick={() => {
                if (onOpenProjectObservability) {
                  onOpenProjectObservability()
                } else {
                  onOpenTabObservability?.('security')
                }
              }}
              title={
                projectName
                  ? `Project Observability & Security (Project Level): Multiplatform metrics for ${projectName}`
                  : 'Project Observability & Security (Project Level)'
              }
              aria-label="Open Project Observability & Security"
              style={railBtnStyle}
            >
              <span>🛡️</span>
            </button>
          )}

          {(onOpenProjectSettings || onOpenDashboardSettings) && (
            <button
              type="button"
              className="right-rail-icon-btn right-rail-settings-btn right-rail-project-settings-btn"
              data-testid="right-rail-project-settings-btn"
              onClick={onOpenProjectSettings || onOpenDashboardSettings}
              title={
                projectName
                  ? `Project Card Settings: Manage active card schedules, channels & rules for ${projectName}`
                  : 'Project Card Settings'
              }
              aria-label="Open Project Card Settings"
              style={railBtnStyle}
            >
              <span>⚙️</span>
            </button>
          )}
        </div>
      </aside>
    )
  }

  // Expanded Mode: Dual-Panel Drawer (Current Tab / Current Agent)
  return (
    <aside
      className="right-tab-action-sidebar is-expanded"
      style={{
        width,
        minWidth: 260,
        maxWidth: 600,
        height: '100%',
        background: '#16171d',
        borderLeft: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 20,
        userSelect: 'none',
        overflowX: 'hidden',
        flexShrink: 0
      }}
      aria-label="Tab Actions and Tools Sidebar"
    >
      {/* Drag resize handle on left border */}
      <div
        className="sidebar-resizer-handle-left"
        onPointerDown={handlePointerDown}
        style={{
          position: 'absolute',
          top: 0,
          left: -4,
          width: 8,
          height: '100%',
          cursor: 'col-resize',
          zIndex: 30
        }}
        title="Drag to resize sidebar"
      />

      {/* Header with Active View Title, Optional Settings Link & Close Button */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)',
          gap: 8
        }}
      >
        <div
          className="right-sidebar-header-title"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            fontWeight: 650,
            color: '#f8fafc'
          }}
        >
          <span style={{ fontSize: 15 }}>
            {activeView === 'tab' ? platformIcon : '🤖'}
          </span>
          <span>
            {activeView === 'tab' ? (activeTabTitle || 'Current Tab') : resolvedAgentTitle}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isDashboard && (onOpenDashboardEdit || onOpenDashboardSettings) && (
            <button
              type="button"
              onClick={onOpenDashboardEdit || onOpenDashboardSettings}
              className="right-sidebar-settings-btn right-sidebar-dashboard-edit-btn"
              data-testid="right-sidebar-header-dashboard-edit-btn"
              title="Dashboard Edit: Manage visible cards & rule overrides"
              aria-label="Open Dashboard Edit"
              style={headerBtnStyle}
            >
              🎛️
            </button>
          )}

          {(onOpenTabObservability || onOpenProjectObservability) && (
            <button
              type="button"
              onClick={() => {
                if (!isDashboard && activeView === 'tab' && onOpenTabObservability) {
                  triggerTabObservability('security')
                } else if (onOpenProjectObservability) {
                  onOpenProjectObservability()
                } else {
                  onOpenTabObservability?.('security', 'tab')
                }
              }}
              className="right-sidebar-observability-btn"
              data-testid="right-sidebar-observability-btn"
              title={(!isDashboard && activeView === 'tab') ? 'Current Tab Observability & Security' : 'Project Observability & Security'}
              aria-label="Open Observability & Security"
              style={headerBtnStyle}
            >
              🛡️
            </button>
          )}

          {(onOpenProjectSettings || onOpenDashboardSettings) && (
            <button
              type="button"
              onClick={onOpenProjectSettings || onOpenDashboardSettings}
              className="right-sidebar-settings-btn right-sidebar-project-settings-btn"
              data-testid="right-sidebar-header-project-settings-btn"
              title="Project Card Settings"
              aria-label="Open Project Card Settings"
              style={headerBtnStyle}
            >
              ⚙️
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            style={headerBtnStyle}
            title="Collapse sidebar to rail"
            aria-label="Close sidebar"
          >
            ×
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div
        style={{
          flex: 1,
          padding: '16px',
          overflowY: 'auto',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >
        {activeView === 'agent' ? (
          /* =======================================================
             PANEL 2: CURRENT AGENT INFORMATION & SPLIT VIEW CONTROL
             ======================================================= */
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            {/* Agent Identity Card */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 10,
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}
            >
              {/* Header Row: Label & Status */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  Current Agent
                </span>
                <span
                  style={{
                    fontSize: 10,
                    color: agentWriteEnabled ? '#4ade80' : '#94a3b8',
                    background: agentWriteEnabled ? 'rgba(74, 222, 128, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                    border: `1px solid ${agentWriteEnabled ? 'rgba(74, 222, 128, 0.25)' : 'rgba(255, 255, 255, 0.1)'}`,
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <span>●</span> {agentWriteEnabled ? 'Write Enabled' : 'Read Monitored'}
                </span>
              </div>

              {/* Title & Agent Tagline */}
              <div>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: '#f8fafc',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}
                >
                  <span>🤖</span>
                  <span>{resolvedAgentTitle}</span>
                </div>
                <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4, lineHeight: 1.4 }}>
                  Autonomous AI agent managing and synthesizing {platformLabel} channels, communications, and responses.
                </div>
              </div>

              {/* Context Details Grid */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {/* Project Card */}
                <div style={infoBoxStyle}>
                  <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Associated Project Card</div>
                  <div style={{ fontSize: 12.5, fontWeight: 650, color: '#c084fc', marginTop: 2 }}>
                    📁 {projectName || 'Standalone Card'}
                  </div>
                  {projectClient && (
                    <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>
                      Client: {projectClient}
                    </div>
                  )}
                </div>

                {/* Company & Model Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Company Scope</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      🏢 {companyName || 'Default Company'}
                    </div>
                  </div>

                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>AI Model</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#93c5fd', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={agentModel || 'Nemotron 3.5'}>
                      🧠 {resolvedShortModel}
                    </div>
                  </div>
                </div>

                {/* Agent Action Buttons: Agent Prompt & Agent Working */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
                  <button
                    type="button"
                    data-testid="right-sidebar-agent-prompt-btn"
                    onClick={onOpenAgentPrompt}
                    style={{
                      ...agentBtnBaseStyle,
                      background: isDashboard ? 'rgba(234, 179, 8, 0.15)' : 'rgba(99, 102, 241, 0.15)',
                      border: `1px solid ${isDashboard ? 'rgba(234, 179, 8, 0.35)' : 'rgba(99, 102, 241, 0.35)'}`,
                      color: isDashboard ? '#fde047' : '#a5b4fc'
                    }}
                  >
                    <span>{isDashboard ? '📊' : '📝'}</span>
                    <span>{isDashboard ? 'Dashboard AI Prompts & Personas' : 'Agent Prompt & Personas'}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="right-sidebar-agent-working-btn"
                    onClick={onOpenAgentWorking}
                    style={{
                      ...agentBtnBaseStyle,
                      background: 'rgba(234, 179, 8, 0.12)',
                      border: '1px solid rgba(234, 179, 8, 0.3)',
                      color: '#fde047'
                    }}
                  >
                    <span>⚡</span>
                    <span>{isDashboard ? 'Dashboard Ingestion & Analysis Audit' : 'Agent Working & Execution Logs'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* =======================================================
             PANEL 1: CURRENT TAB ACTIONS & TOOLS (EXISTING COMPREHENSIVE VIEW)
             ======================================================= */
          <>
            {/* Active Tab Comprehensive Info Card */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 10,
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}
            >
              {/* Header Row: Label & Status */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  Active Tab
                </span>
                <span
                  style={{
                    fontSize: 10,
                    color: '#4ade80',
                    background: 'rgba(74, 222, 128, 0.1)',
                    border: '1px solid rgba(74, 222, 128, 0.25)',
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <span>●</span> {connectionStatus || 'Connected'}
                </span>
              </div>

              {/* Title & URL */}
              <div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 650,
                    color: '#f8fafc',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                  title={activeTabTitle || domain || 'Browser Tab'}
                >
                  {activeTabTitle || domain || 'Browser Tab'}
                </div>
                {currentUrl && (
                  <div
                    style={{
                      fontSize: 11,
                      color: '#94a3b8',
                      background: 'rgba(0, 0, 0, 0.35)',
                      padding: '5px 8px',
                      borderRadius: 6,
                      fontFamily: 'monospace',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginTop: 6
                    }}
                    title={currentUrl}
                  >
                    {currentUrl}
                  </div>
                )}
              </div>

              {/* Context Details Grid */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 2 }}>
                {/* Row 1: Company Scope and Card / App Type */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Company Scope</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      🏢 {companyName || 'Default Company'}
                    </div>
                  </div>

                  <div style={infoBoxStyle}>
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Card / App Type</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {platform ? `${platformIcon} ${platform.toUpperCase()}` : `🌐 ${cardType || 'Web Tab'}`}
                    </div>
                  </div>
                </div>

                {/* Row 2: Profile Identity */}
                <div style={infoBoxStyle}>
                  <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Profile Identity</div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#cbd5e1',
                      marginTop: 2,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      wordBreak: 'break-all'
                    }}
                    title={profileName || 'Active Profile'}
                  >
                    <span style={{ flexShrink: 0 }}>👤</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {profileName || 'Active Profile'}
                    </span>
                  </div>
                </div>

                {/* Row 3: Project Card */}
                <div style={infoBoxStyle}>
                  <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Project Card</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={projectName || 'Standalone Tab'}>
                    📁 {projectName || 'Standalone Tab'}
                  </div>
                  {projectClient && (
                    <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                      Client: {projectClient}
                    </div>
                  )}
                </div>
              </div>

              {projectDescription && (
                <div
                  style={{
                    fontSize: 11,
                    color: '#94a3b8',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: 6,
                    padding: '6px 10px',
                    lineHeight: 1.4
                  }}
                >
                  {projectDescription}
                </div>
              )}
            </div>

            {/* Available Actions Section */}
            {isDashboard ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Dashboard Actions
                </div>

                {/* 1. Dashboard Edit */}
                <button
                  type="button"
                  data-testid="right-sidebar-dashboard-edit-btn"
                  onClick={onOpenDashboardEdit || onOpenDashboardSettings}
                  style={actionBtnStyle('linear-gradient(135deg, rgba(234, 179, 8, 0.15) 0%, rgba(161, 98, 7, 0.2) 100%)', 'rgba(234, 179, 8, 0.4)')}
                >
                  <span style={{ fontSize: 20 }}>🎛️</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 650, fontSize: 13, color: '#fde047' }}>
                      Dashboard Edit: Cards & Rules
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                      Manage visible cards, chat feeds, rule overrides, and alert settings
                    </div>
                  </div>
                </button>

                {/* 2. Project Observability & Security */}
                <button
                  type="button"
                  data-testid="right-sidebar-project-observability-btn"
                  onClick={() => {
                    if (onOpenProjectObservability) {
                      onOpenProjectObservability()
                    } else {
                      onOpenTabObservability?.('security')
                    }
                  }}
                  style={actionBtnStyle('rgba(34, 197, 94, 0.08)', 'rgba(34, 197, 94, 0.25)')}
                >
                  <span style={{ fontSize: 20 }}>🛡️</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 650, fontSize: 13, color: '#4ade80' }}>
                      Project Observability & Security
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                      4-factor ban detection radar, pacing jitter, and live network telemetry
                    </div>
                  </div>
                </button>

                {/* 3. Project Card Settings */}
                {(onOpenProjectSettings || onOpenDashboardSettings) && (
                  <button
                    type="button"
                    data-testid="right-sidebar-project-settings-action-btn"
                    onClick={onOpenProjectSettings || onOpenDashboardSettings}
                    style={actionBtnStyle('rgba(59, 130, 246, 0.08)', 'rgba(59, 130, 246, 0.25)')}
                  >
                    <span style={{ fontSize: 20 }}>⚙️</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: '#60a5fa' }}>
                        Project Card Settings
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                        Configure scrape intervals (20s, 30s, 1m, 5m), engine mode & channels
                      </div>
                    </div>
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Available Actions
                </div>

                {/* 1. Platform Control Suite Button (if available) */}
                {platformControl && (
                  <button
                    type="button"
                    onClick={platformControl.onClick}
                    data-testid="right-sidebar-platform-control-btn"
                    style={actionBtnStyle('linear-gradient(135deg, rgba(37, 99, 235, 0.15) 0%, rgba(30, 58, 138, 0.2) 100%)', 'rgba(59, 130, 246, 0.4)')}
                  >
                    <span style={{ fontSize: 20 }}>⚙️</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 13, color: '#60a5fa' }}>
                        {platformControl.label}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                        Manage channel matrix, scraping intervals, and live audit logs
                      </div>
                    </div>
                  </button>
                )}

                {/* 2. All APIs & Endpoints Button */}
                <button
                  type="button"
                  data-testid="right-sidebar-all-apis-btn"
                  onClick={() => triggerTabObservability('apis')}
                  style={actionBtnStyle('rgba(59, 130, 246, 0.08)', 'rgba(59, 130, 246, 0.25)')}
                >
                  <span style={{ fontSize: 20 }}>🌐</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 650, fontSize: 13, color: '#93c5fd' }}>
                      All APIs & Endpoints
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                      Inspect live endpoints, cURL syntax, headers & in-browser replay runner
                    </div>
                  </div>
                </button>

                {/* 3. All Caches & Storage Values Button */}
                <button
                  type="button"
                  data-testid="right-sidebar-all-caches-btn"
                  onClick={() => triggerTabObservability('storage')}
                  style={actionBtnStyle('rgba(168, 85, 247, 0.08)', 'rgba(168, 85, 247, 0.25)')}
                >
                  <span style={{ fontSize: 20 }}>🍪</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 650, fontSize: 13, color: '#c084fc' }}>
                      All Caches & Storage Values
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                      Live cookie flags, local storage tokens, and access frequency hit counters
                    </div>
                  </div>
                </button>

                {/* 4. Current Tab Observability & Security Button */}
                <button
                  type="button"
                  data-testid="right-sidebar-tab-security-btn"
                  onClick={() => triggerTabObservability('security')}
                  style={actionBtnStyle('rgba(34, 197, 94, 0.08)', 'rgba(34, 197, 94, 0.25)')}
                >
                  <span style={{ fontSize: 20 }}>🛡️</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 650, fontSize: 13, color: '#4ade80' }}>
                      Current Tab Observability & Security
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                      4-factor ban detection radar, polling pacing, and agent write velocity
                    </div>
                  </div>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Sticky Footer: Project Settings & Workspace Re-auth (Platform Tabs Only) */}
      {activeView === 'tab' && !isDashboard && (
        <div
          className="right-sidebar-sticky-footer"
          style={{
            padding: '12px 16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(22, 23, 29, 0.95)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            flexShrink: 0
          }}
        >
          {(onOpenProjectSettings || onOpenDashboardSettings) && (
            <button
              type="button"
              onClick={onOpenProjectSettings || onOpenDashboardSettings}
              className="right-sidebar-project-settings-btn"
              data-testid="right-sidebar-sticky-project-settings-btn"
              style={footerBtnStyle('rgba(59, 130, 246, 0.1)', 'rgba(59, 130, 246, 0.3)')}
            >
              <span style={{ fontSize: 18 }}>⚙️</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 650, fontSize: 12.5, color: '#93c5fd' }}>
                  Project Card Settings
                </div>
                <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                  Scrape intervals, engine mode & channel matrix
                </div>
              </div>
            </button>
          )}

          {onReauthenticate && (
            <button
              type="button"
              onClick={onReauthenticate}
              className="right-sidebar-reauth-btn"
              data-testid="right-sidebar-reauth-btn"
              style={footerBtnStyle('rgba(239, 68, 68, 0.08)', 'rgba(239, 68, 68, 0.25)')}
            >
              <span style={{ fontSize: 18 }}>🔄</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 650, fontSize: 12.5, color: '#f87171' }}>
                  Re-authenticate Workspace
                </div>
                <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                  Refresh session tokens, SSO login, or update credentials
                </div>
              </div>
            </button>
          )}
        </div>
      )}
    </aside>
  )
}
