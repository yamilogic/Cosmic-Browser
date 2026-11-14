import React from 'react'

export interface TabInfoModalProps {
  open: boolean
  onClose: () => void
  currentUrl?: string
  activeTabTitle?: string
  companyName?: string | null
  profileName?: string | null
  projectName?: string | null
  projectClient?: string | null
  projectDescription?: string | null
  platform?: string | null
  connectionStatus?: string | null
  cardType?: string | null
}

export const TabInfoModal: React.FC<TabInfoModalProps> = ({
  open,
  onClose,
  currentUrl,
  activeTabTitle,
  companyName,
  profileName,
  projectName,
  projectClient,
  projectDescription,
  platform,
  connectionStatus,
  cardType
}) => {
  if (!open) return null

  const domain = currentUrl ? currentUrl.replace(/^https?:\/\//i, '').split('/')[0] : 'cosmic://local'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tab-info-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 540,
          background: '#16171d',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: 12,
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(255, 255, 255, 0.02)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 20 }}>ℹ️</span>
            <div>
              <h2
                id="tab-info-modal-title"
                style={{ fontSize: 16, fontWeight: 650, color: '#f8fafc', margin: 0 }}
              >
                Tab Information & Context
              </h2>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                Detailed identity and configuration for this viewport
              </div>
            </div>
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
              borderRadius: 6,
              fontSize: 18,
              lineHeight: 1
            }}
            title="Close modal"
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        {/* Body Info Grid */}
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Active Tab & URL */}
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 8,
              padding: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                Tab Title
              </span>
              <span
                style={{
                  fontSize: 11,
                  color: '#4ade80',
                  background: 'rgba(74, 222, 128, 0.1)',
                  padding: '2px 8px',
                  borderRadius: 12,
                  fontWeight: 600
                }}
              >
                ● {connectionStatus || 'Active'}
              </span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 650, color: '#f8fafc', marginTop: 4 }}>
              {activeTabTitle || domain}
            </div>
            {currentUrl && (
              <div
                style={{
                  fontSize: 12,
                  color: '#94a3b8',
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: '6px 10px',
                  borderRadius: 6,
                  fontFamily: 'monospace',
                  marginTop: 8,
                  wordBreak: 'break-all'
                }}
              >
                {currentUrl}
              </div>
            )}
          </div>

          {/* Context Details Table */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12
            }}
          >
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 8,
                padding: '12px'
              }}
            >
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Company Scope</div>
              <div style={{ fontSize: 13, fontWeight: 650, color: '#cbd5e1', marginTop: 4 }}>
                🏢 {companyName || 'Default Company'}
              </div>
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 8,
                padding: '12px'
              }}
            >
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Profile Identity</div>
              <div style={{ fontSize: 13, fontWeight: 650, color: '#cbd5e1', marginTop: 4 }}>
                👤 {profileName || 'Active Profile'}
              </div>
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 8,
                padding: '12px'
              }}
            >
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Project Card</div>
              <div style={{ fontSize: 13, fontWeight: 650, color: '#cbd5e1', marginTop: 4 }}>
                📁 {projectName || 'Standalone Tab'}
              </div>
              {projectClient && (
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                  Client: {projectClient}
                </div>
              )}
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 8,
                padding: '12px'
              }}
            >
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Card / App Type</div>
              <div style={{ fontSize: 13, fontWeight: 650, color: '#cbd5e1', marginTop: 4 }}>
                {platform ? `⚡ ${platform.toUpperCase()}` : `🌐 ${cardType || 'Web Browser'}`}
              </div>
            </div>
          </div>

          {projectDescription && (
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 8,
                padding: '12px'
              }}
            >
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Project Description</div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4, lineHeight: 1.4 }}>
                {projectDescription}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '12px 20px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(255, 255, 255, 0.02)'
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '6px 16px',
              borderRadius: 6,
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#f8fafc',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
