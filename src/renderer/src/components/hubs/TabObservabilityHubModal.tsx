import React, { useState, useEffect } from 'react'
import { TabApisSection } from './tab-observability/TabApisSection'
import { TabStorageSection } from './tab-observability/TabStorageSection'
import { TabSecurityRadarSection } from './tab-observability/TabSecurityRadarSection'

export interface TabObservabilityHubModalProps {
  open?: boolean
  initialTab?: 'apis' | 'storage' | 'security'
  onClose: () => void
  platform?: string | null
  currentUrl?: string
  tabTitle?: string
  partitionKey?: string
  projectName?: string | null
  companyName?: string | null
  connectionStatus?: string | null
  scheduleIntervalMinutes?: number | null
}

export const TabObservabilityHubModal: React.FC<TabObservabilityHubModalProps> = ({
  open = true,
  initialTab = 'apis',
  onClose,
  platform,
  currentUrl,
  tabTitle,
  partitionKey,
  projectName,
  companyName,
  connectionStatus,
  scheduleIntervalMinutes
}) => {
  const [activeCategory, setActiveCategory] = useState<'apis' | 'storage' | 'security'>(initialTab)

  useEffect(() => {
    setActiveCategory(initialTab)
  }, [initialTab])

  if (!open) return null

  const resolvedPlatform = (platform || 'web').toLowerCase()
  const platformIcon =
    resolvedPlatform === 'whatsapp'
      ? '📱'
      : resolvedPlatform === 'teams'
        ? '👥'
        : resolvedPlatform === 'slack'
          ? '⚡'
          : '🌐'

  const platformLabel =
    resolvedPlatform === 'whatsapp'
      ? 'WhatsApp'
      : resolvedPlatform === 'teams'
        ? 'Microsoft Teams'
        : resolvedPlatform === 'slack'
          ? 'Slack'
          : 'Web Platform'

  const navCategories = [
    {
      id: 'apis' as const,
      label: 'All APIs & cURL',
      icon: '🌐',
      description: 'Live endpoints, curl & test runner'
    },
    {
      id: 'storage' as const,
      label: 'Storage & Caches',
      icon: '🍪',
      description: 'Cookies, tokens & hit counters'
    },
    {
      id: 'security' as const,
      label: 'Observability & Ban Risk',
      icon: '🛡️',
      description: '4-factor radar & pacing metrics'
    }
  ]

  return (
    <div
      className="add-platform-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.45)',
        backdropFilter: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1300
      }}
      data-testid="tab-observability-hub-modal"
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
        aria-labelledby="tab-observability-title"
        style={{
          width: 'min(1180px, 96vw)',
          height: 'min(86vh, 760px)',
          maxHeight: 'min(86vh, 760px)',
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#f8fafc',
          userSelect: 'none',
          background: '#0d0f17',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 12,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: '#131620'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'rgba(59, 130, 246, 0.15)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20
              }}
            >
              <span>{platformIcon}</span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2
                  id="tab-observability-title"
                  style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}
                >
                  {tabTitle || platformLabel} · Observability & Developer Hub
                </h2>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: '#60a5fa',
                    background: 'rgba(59, 130, 246, 0.15)',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                    padding: '2px 8px',
                    borderRadius: 4
                  }}
                >
                  {platformLabel}
                </span>
                {projectName && (
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 650,
                      color: '#a78bfa',
                      background: 'rgba(167, 139, 250, 0.15)',
                      border: '1px solid rgba(167, 139, 250, 0.3)',
                      padding: '2px 8px',
                      borderRadius: 4
                    }}
                  >
                    📁 {projectName}
                  </span>
                )}
              </div>
              <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#94a3b8' }}>
                Live API endpoints, cURL generation, cookies & caches, and 4-factor bot detection risk analysis
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-tab-observability-btn"
            onClick={onClose}
            aria-label="Close Tab Observability Hub"
            title="Close"
            style={{
              fontSize: 18,
              lineHeight: 1,
              width: 32,
              height: 32,
              borderRadius: 6,
              background: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
          >
            ×
          </button>
        </header>

        {/* Modal Body: Left Navigation Sidebar + Content Area */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Left Navigation Sidebar */}
          <aside
            style={{
              width: 260,
              minWidth: 260,
              borderRight: '1px solid rgba(255, 255, 255, 0.08)',
              background: '#11131a',
              padding: '16px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6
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
              Observability Tools
            </div>

            {navCategories.map((cat) => {
              const isSelected = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`category-tab-${cat.id}`}
                  onClick={() => setActiveCategory(cat.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: isSelected ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                    color: isSelected ? '#60a5fa' : '#cbd5e1',
                    border: isSelected ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: isSelected ? 650 : 500,
                    textAlign: 'left',
                    transition: 'all 0.12s ease'
                  }}
                >
                  <span style={{ fontSize: 16 }}>{cat.icon}</span>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span>{cat.label}</span>
                    <span style={{ fontSize: 10, color: isSelected ? '#93c5fd' : '#64748b', fontWeight: 400 }}>
                      {cat.description}
                    </span>
                  </div>
                </button>
              )
            })}

            {companyName && (
              <div
                style={{
                  marginTop: 'auto',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 6,
                  padding: '8px 10px',
                  fontSize: 11,
                  color: '#94a3b8'
                }}
              >
                <div>🏢 Company: <strong style={{ color: '#cbd5e1' }}>{companyName}</strong></div>
                {partitionKey && (
                  <div style={{ fontSize: 9.5, color: '#64748b', fontFamily: 'monospace', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    Partition: {partitionKey}
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* Right Main Content Area */}
          <main
            style={{
              flex: 1,
              padding: 20,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              background: '#0d0f17'
            }}
          >
            {activeCategory === 'apis' && (
              <TabApisSection
                platform={platform}
                currentUrl={currentUrl}
                partitionKey={partitionKey}
                tabTitle={tabTitle}
              />
            )}

            {activeCategory === 'storage' && (
              <TabStorageSection
                platform={platform}
                currentUrl={currentUrl}
                partitionKey={partitionKey}
                tabTitle={tabTitle}
              />
            )}

            {activeCategory === 'security' && (
              <TabSecurityRadarSection
                platform={platform}
                currentUrl={currentUrl}
                partitionKey={partitionKey}
                tabTitle={tabTitle}
                connectionStatus={connectionStatus}
                scheduleIntervalMinutes={scheduleIntervalMinutes}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
