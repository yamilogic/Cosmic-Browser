import React, { useState, useRef, useCallback } from 'react'

export interface RightTabActionSidebarProps {
  open: boolean
  onClose: () => void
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
}

export const RightTabActionSidebar: React.FC<RightTabActionSidebarProps> = ({
  open,
  onClose,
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
  onWidthChange
}) => {
  const [width, setWidth] = useState(initialWidth)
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

  if (!open) return null

  const domain = currentUrl ? currentUrl.replace(/^https?:\/\//i, '').split('/')[0] : ''

  return (
    <aside
      className="right-tab-action-sidebar"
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
        overflowX: 'hidden'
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

      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>⚡</span>
          <span style={{ fontWeight: 600, fontSize: 13, color: '#f1f5f9' }}>
            Tab Actions & Tools
          </span>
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
          title="Close sidebar"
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

          {/* Context Details Grid (Auto-Adjusting Flexible Layout) */}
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

            {/* Row 2: Profile Identity (Full Width for clean email display) */}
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

            {/* Row 3: Project Card (Full Width) */}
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
      </div>

      {/* Locked Sticky Footer: Re-authenticate Workspace Button */}
      {onReauthenticate && (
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
