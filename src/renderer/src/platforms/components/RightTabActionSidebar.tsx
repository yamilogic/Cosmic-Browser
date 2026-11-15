import React, { useState, useRef, useCallback } from 'react'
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
  isSplitMode = false,
  onToggleSplitView,
  defaultView = 'tab'
}) => {
  const [width, setWidth] = useState(initialWidth)
  const [activeView, setActiveView] = useState<'tab' | 'agent'>(defaultView)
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
  const resolvedPlatform = (platform || 'slack').toLowerCase()
  const platformLabel =
    resolvedPlatform === 'teams' ? 'Teams' : resolvedPlatform === 'whatsapp' ? 'WhatsApp' : 'Slack'
  const platformIcon =
    resolvedPlatform === 'teams' ? '👥' : resolvedPlatform === 'whatsapp' ? '📱' : '⚡'
  const resolvedAgentTitle = agentName || `${platformLabel} Agent`
  const resolvedShortModel = formatShortModelName(agentModel || 'nvidia/nemotron-3.5')

  // Collapsed Mode: 48px Slim Vertical Rail (Symmetrical to Left Sidebar Rail)
  if (!open) {
    return (
      <aside
        className="right-tab-action-sidebar is-collapsed"
        style={{
          width: 48,
          minWidth: 48,
          maxWidth: 48,
          height: '100%',
          background: '#16171d',
          borderLeft: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '12px 0',
          gap: 10,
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
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: 16
          }}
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
          title={`Current Agent: ${resolvedAgentTitle} · ${projectName || 'Project'} (Click to view Agent Info & Split Chat)`}
          aria-label="Open Current Agent info"
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: 16
          }}
        >
          <span>🤖</span>
        </button>

        {/* Divider */}
        <div style={{ width: 24, height: 1, background: 'rgba(255, 255, 255, 0.08)', margin: '4px 0' }} />

        {/* Button 3: Expand Toggle */}
        <button
          type="button"
          className="right-rail-icon-btn"
          data-testid="right-rail-expand-btn"
          onClick={onToggleOpen || onClose}
          title="Expand right sidebar"
          aria-label="Expand right sidebar"
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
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

      {/* Header with Dual-Panel Switcher & Close Button */}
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
          className="right-sidebar-tab-pills"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            background: 'rgba(0, 0, 0, 0.35)',
            padding: 3,
            borderRadius: 8,
            border: '1px solid rgba(255, 255, 255, 0.06)'
          }}
        >
          <button
            type="button"
            className={`right-sidebar-tab-pill ${activeView === 'tab' ? 'is-active' : ''}`}
            data-testid="right-sidebar-tab-view-btn"
            onClick={() => setActiveView('tab')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 9px',
              borderRadius: 6,
              border: activeView === 'tab' ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid transparent',
              background: activeView === 'tab' ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
              color: activeView === 'tab' ? '#f8fafc' : '#94a3b8',
              fontSize: 11.5,
              fontWeight: 650,
              cursor: 'pointer'
            }}
          >
            <span>{platformIcon}</span>
            <span>Current Tab</span>
          </button>
          <button
            type="button"
            className={`right-sidebar-tab-pill ${activeView === 'agent' ? 'is-active' : ''}`}
            data-testid="right-sidebar-agent-view-btn"
            onClick={() => setActiveView('agent')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 9px',
              borderRadius: 6,
              border: activeView === 'agent' ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid transparent',
              background: activeView === 'agent' ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
              color: activeView === 'agent' ? '#f8fafc' : '#94a3b8',
              fontSize: 11.5,
              fontWeight: 650,
              cursor: 'pointer'
            }}
          >
            <span>🤖</span>
            <span>Current Agent</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: 4,
            borderRadius: 4,
            fontSize: 16,
            lineHeight: 1
          }}
          title="Collapse sidebar to rail"
          aria-label="Close sidebar"
        >
          ×
        </button>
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
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: 6,
                    padding: '8px 10px'
                  }}
                >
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
                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 6,
                      padding: '8px 10px'
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Company Scope</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      🏢 {companyName || 'Default Company'}
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 6,
                      padding: '8px 10px'
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>AI Model</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#93c5fd', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={agentModel || 'Nemotron 3.5'}>
                      🧠 {resolvedShortModel}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Split View Launch Action */}
            {onToggleSplitView && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Agent Split Screen Control
                </div>
                <button
                  type="button"
                  onClick={onToggleSplitView}
                  className="right-sidebar-split-trigger-btn"
                  data-testid="right-sidebar-split-trigger-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    background: isSplitMode
                      ? 'linear-gradient(135deg, rgba(168, 85, 247, 0.2) 0%, rgba(126, 34, 206, 0.25) 100%)'
                      : 'linear-gradient(135deg, rgba(37, 99, 235, 0.15) 0%, rgba(30, 58, 138, 0.2) 100%)',
                    border: isSplitMode
                      ? '1px solid rgba(168, 85, 247, 0.45)'
                      : '1px solid rgba(59, 130, 246, 0.4)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: '#f8fafc',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span style={{ fontSize: 22 }}>◫</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 650, fontSize: 13, color: isSplitMode ? '#c084fc' : '#60a5fa' }}>
                      {isSplitMode ? 'Split View Active (50/50)' : 'Open in Split View (50/50)'}
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                      {isSplitMode
                        ? 'Click to restore full-screen platform webview (100%)'
                        : 'Launch side-by-side view with live platform on left and agent on right'}
                    </div>
                  </div>
                </button>
              </div>
            )}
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
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 8
                  }}
                >
                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 6,
                      padding: '8px 10px'
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Company Scope</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      🏢 {companyName || 'Default Company'}
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 6,
                      padding: '8px 10px'
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Card / App Type</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {platform ? `⚡ ${platform.toUpperCase()}` : `🌐 ${cardType || 'Web Tab'}`}
                    </div>
                  </div>
                </div>

                {/* Row 2: Profile Identity */}
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: 6,
                    padding: '8px 10px'
                  }}
                >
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
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: 6,
                    padding: '8px 10px'
                  }}
                >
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

            {/* Action Buttons Section */}
            {platformControl && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Available Actions
                </div>

                {/* Platform Control Suite Button */}
                <button
                  type="button"
                  onClick={platformControl.onClick}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    padding: '12px 14px',
                    background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.15) 0%, rgba(30, 58, 138, 0.2) 100%)',
                    border: '1px solid rgba(59, 130, 246, 0.4)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: '#f8fafc',
                    transition: 'all 0.15s ease'
                  }}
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
              </div>
            )}
          </>
        )}
      </div>

      {/* Locked Sticky Footer: Re-authenticate Workspace Button (Only in Tab view) */}
      {activeView === 'tab' && onReauthenticate && (
        <div
          className="right-sidebar-sticky-footer"
          style={{
            padding: '12px 16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(22, 23, 29, 0.95)',
            backdropFilter: 'blur(8px)',
            flexShrink: 0
          }}
        >
          <button
            type="button"
            onClick={onReauthenticate}
            className="right-sidebar-reauth-btn"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              width: '100%',
              padding: '12px 14px',
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              borderRadius: 8,
              cursor: 'pointer',
              textAlign: 'left',
              color: '#f8fafc',
              transition: 'all 0.15s ease'
            }}
          >
            <span style={{ fontSize: 20 }}>🔄</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 650, fontSize: 13, color: '#f87171' }}>
                Re-authenticate Workspace
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                Refresh session tokens, SSO login, or update credentials
              </div>
            </div>
          </button>
        </div>
      )}
    </aside>
  )
}
