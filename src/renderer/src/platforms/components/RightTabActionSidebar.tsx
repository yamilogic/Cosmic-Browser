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
  onOpenTabInfo: () => void
  onReauthenticate?: () => void
  companyName?: string | null
  profileName?: string | null
  projectName?: string | null
  initialWidth?: number
  onWidthChange?: (width: number) => void
}

export const RightTabActionSidebar: React.FC<RightTabActionSidebarProps> = ({
  open,
  onClose,
  currentUrl,
  activeTabTitle,
  platformControl,
  onOpenTabInfo,
  onReauthenticate,
  companyName,
  profileName,
  projectName,
  initialWidth = 320,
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
      const newWidth = Math.max(260, Math.min(600, startWidth.current + delta))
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
        userSelect: 'none'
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
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >
        {/* Active Tab Preview Card */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.07)',
            borderRadius: 8,
            padding: '12px'
          }}
        >
          <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>
            Active Tab
          </div>
          <div style={{ fontSize: 14, fontWeight: 650, color: '#f8fafc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {activeTabTitle || domain || 'Browser Tab'}
          </div>
          {currentUrl && (
            <div style={{ fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
              {currentUrl}
            </div>
          )}

          {/* Context Tag Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
            {companyName && (
              <span style={{ fontSize: 10, background: 'rgba(99, 102, 241, 0.15)', color: '#a5b4fc', padding: '2px 6px', borderRadius: 4 }}>
                🏢 {companyName}
              </span>
            )}
            {profileName && (
              <span style={{ fontSize: 10, background: 'rgba(168, 85, 247, 0.15)', color: '#d8b4fe', padding: '2px 6px', borderRadius: 4 }}>
                👤 {profileName}
              </span>
            )}
            {projectName && (
              <span style={{ fontSize: 10, background: 'rgba(16, 185, 129, 0.15)', color: '#6ee7b7', padding: '2px 6px', borderRadius: 4 }}>
                📁 {projectName}
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
            Available Actions
          </div>

          {/* 1. Platform Control Suite Button (if platform has control suite) */}
          {platformControl && (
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
          )}

          {/* 2. Tab Information Button (Available on ALL tabs) */}
          <button
            type="button"
            onClick={onOpenTabInfo}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              padding: '12px 14px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 8,
              cursor: 'pointer',
              textAlign: 'left',
              color: '#f8fafc',
              transition: 'all 0.15s ease'
            }}
          >
            <span style={{ fontSize: 20 }}>ℹ️</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 650, fontSize: 13, color: '#e2e8f0' }}>
                Tab Information
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>
                View company, profile, project card, and connection details
              </div>
            </div>
          </button>

          {/* 3. Re-authenticate Workspace Button (if onReauthenticate passed) */}
          {onReauthenticate && (
            <button
              type="button"
              onClick={onReauthenticate}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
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
          )}
        </div>
      </div>
    </aside>
  )
}
