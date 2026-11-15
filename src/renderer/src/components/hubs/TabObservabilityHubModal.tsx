import React, { useState, useEffect, useMemo } from 'react'
import { TabApisSection } from './tab-observability/TabApisSection'
import { TabStorageSection } from './tab-observability/TabStorageSection'
import { TabSecurityRadarSection } from './tab-observability/TabSecurityRadarSection'
import type { ProjectSource } from '../../../../shared/dashboard-contract'
import type { TabObservabilityScope } from '../../../../shared/tab-observability-types'

export interface TabObservabilityHubModalProps {
  open?: boolean
  initialTab?: 'apis' | 'storage' | 'security'
  scope?: TabObservabilityScope
  onClose: () => void
  platform?: string | null
  currentUrl?: string
  tabTitle?: string
  partitionKey?: string
  projectName?: string | null
  companyName?: string | null
  connectionStatus?: string | null
  scheduleIntervalMinutes?: number | null
  projectSources?: ProjectSource[]
  projectCardId?: string | null
}

export const TabObservabilityHubModal: React.FC<TabObservabilityHubModalProps> = ({
  open = true,
  initialTab = 'apis',
  scope = 'tab',
  onClose,
  platform,
  currentUrl,
  tabTitle,
  partitionKey,
  projectName,
  companyName,
  connectionStatus,
  scheduleIntervalMinutes,
  projectSources,
  projectCardId
}) => {
  const [activeCategory, setActiveCategory] = useState<'apis' | 'storage' | 'security'>(initialTab)
  const [selectedSourcePlatform, setSelectedSourcePlatform] = useState<string>('all')

  useEffect(() => {
    setActiveCategory(initialTab)
  }, [initialTab])

  const availableSources = useMemo(() => {
    if (!projectSources || projectSources.length === 0) {
      if (platform) {
        const p = platform.toLowerCase()
        const icon = p === 'whatsapp' ? '📱' : p === 'teams' ? '👥' : p === 'slack' ? '⚡' : '🌐'
        const label =
          p === 'whatsapp'
            ? 'WhatsApp'
            : p === 'teams'
              ? 'Microsoft Teams'
              : p === 'slack'
                ? 'Slack'
                : p.toUpperCase()
        const partKey = partitionKey || `persist:${p}`
        return [{ platform: p, label, icon, partitionKey: partKey }]
      }
      return [
        {
          platform: 'slack',
          label: 'Slack',
          icon: '⚡',
          partitionKey: projectCardId ? `persist:card-${projectCardId}-slack` : 'persist:slack'
        },
        {
          platform: 'whatsapp',
          label: 'WhatsApp',
          icon: '📱',
          partitionKey: projectCardId ? `persist:card-${projectCardId}-whatsapp` : 'persist:whatsapp'
        },
        {
          platform: 'teams',
          label: 'Teams',
          icon: '👥',
          partitionKey: projectCardId ? `persist:card-${projectCardId}-teams` : 'persist:teams'
        }
      ]
    }
    const seen = new Set<string>()
    const list: { platform: string; label: string; icon: string; partitionKey: string }[] = []
    for (const src of projectSources) {
      const p = (src.platform || 'slack').toLowerCase()
      if (!seen.has(p)) {
        seen.add(p)
        const icon = p === 'whatsapp' ? '📱' : p === 'teams' ? '👥' : p === 'slack' ? '⚡' : '🌐'
        const label =
          p === 'whatsapp'
            ? 'WhatsApp'
            : p === 'teams'
              ? 'Microsoft Teams'
              : p === 'slack'
                ? 'Slack'
                : p.toUpperCase()
        const partKey = projectCardId
          ? `persist:card-${projectCardId}-${p}`
          : (partitionKey || `persist:${p}`)
        list.push({ platform: p, label, icon, partitionKey: partKey })
      }
    }
    return list
  }, [projectSources, platform, partitionKey, projectCardId])

  if (!open) return null

  const isProjectScope = scope === 'project'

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

  // Determine active section parameters based on scope and source switcher
  const activeSectionPlatform = isProjectScope
    ? selectedSourcePlatform === 'all'
      ? availableSources[0]?.platform || 'web'
      : selectedSourcePlatform
    : platform

  const activeSectionPartitionKey = isProjectScope
    ? selectedSourcePlatform === 'all'
      ? availableSources[0]?.partitionKey || partitionKey
      : availableSources.find((s) => s.platform === selectedSourcePlatform)?.partitionKey || partitionKey
    : partitionKey

  const activeSectionPartitionKeys = isProjectScope
    ? selectedSourcePlatform === 'all'
      ? availableSources.map((s) => s.partitionKey).filter(Boolean)
      : activeSectionPartitionKey
        ? [activeSectionPartitionKey]
        : undefined
    : partitionKey
      ? [partitionKey]
      : undefined

  const activeSectionTitle = isProjectScope
    ? selectedSourcePlatform === 'all'
      ? `${projectName || 'Project'} (All Sources)`
      : `${projectName || 'Project'} · ${availableSources.find((s) => s.platform === selectedSourcePlatform)?.label || selectedSourcePlatform}`
    : tabTitle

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

  const pillBtnStyle = (isSelected: boolean): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '4px 10px',
    borderRadius: 6,
    fontSize: 11.5,
    fontWeight: isSelected ? 700 : 500,
    background: isSelected ? 'rgba(59, 130, 246, 0.22)' : 'rgba(255, 255, 255, 0.04)',
    color: isSelected ? '#93c5fd' : '#94a3b8',
    border: isSelected ? '1px solid rgba(59, 130, 246, 0.45)' : '1px solid rgba(255, 255, 255, 0.08)',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  })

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
                background: isProjectScope ? 'rgba(167, 139, 250, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                border: isProjectScope ? '1px solid rgba(167, 139, 250, 0.3)' : '1px solid rgba(59, 130, 246, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20
              }}
            >
              <span>{isProjectScope ? '📁' : platformIcon}</span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2
                  id="tab-observability-title"
                  style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}
                >
                  {isProjectScope
                    ? `📁 ${projectName || 'Project'} · Project Observability & Developer Hub`
                    : `${platformIcon} ${tabTitle || platformLabel} · Active Tab Observability & Network`}
                </h2>
                {isProjectScope ? (
                  <>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: '#a78bfa',
                        background: 'rgba(167, 139, 250, 0.15)',
                        border: '1px solid rgba(167, 139, 250, 0.3)',
                        padding: '2px 8px',
                        borderRadius: 4
                      }}
                    >
                      PROJECT LEVEL
                    </span>
                    {projectName && (
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 650,
                          color: '#60a5fa',
                          background: 'rgba(59, 130, 246, 0.15)',
                          border: '1px solid rgba(59, 130, 246, 0.3)',
                          padding: '2px 8px',
                          borderRadius: 4
                        }}
                      >
                        📁 {projectName}
                      </span>
                    )}
                  </>
                ) : (
                  <>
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
                  </>
                )}
              </div>
              <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#94a3b8' }}>
                {isProjectScope
                  ? 'Multiplatform developer observability across all sources configured on this project card'
                  : 'Live API endpoints, cURL generation, cookies, and bot detection for this active webview'}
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

        {/* Multiplatform Source Switcher Pills (Project Scope Only) */}
        {isProjectScope && (
          <div
            data-testid="project-multiplatform-switcher"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 20px',
              background: '#10121b',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              overflowX: 'auto'
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginRight: 4
              }}
            >
              Project Sources:
            </span>
            <button
              type="button"
              data-testid="source-pill-all"
              onClick={() => setSelectedSourcePlatform('all')}
              style={pillBtnStyle(selectedSourcePlatform === 'all')}
            >
              <span>🌐</span>
              <span>All Project Sources</span>
            </button>
            {availableSources.map((src) => {
              const isSelected = selectedSourcePlatform === src.platform
              return (
                <button
                  key={src.platform}
                  type="button"
                  data-testid={`source-pill-${src.platform}`}
                  onClick={() => setSelectedSourcePlatform(src.platform)}
                  style={pillBtnStyle(isSelected)}
                >
                  <span>{src.icon}</span>
                  <span>{src.label}</span>
                </button>
              )
            })}
          </div>
        )}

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

            {isProjectScope ? (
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
                <div>📁 Project: <strong style={{ color: '#cbd5e1' }}>{projectName || 'Active Project Card'}</strong></div>
                {companyName && (
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>🏢 Company: {companyName}</div>
                )}
                <div style={{ fontSize: 9.5, color: '#64748b', marginTop: 4 }}>
                  Sources: {availableSources.map((s) => s.label).join(', ') || 'Slack, WhatsApp, Teams'}
                </div>
              </div>
            ) : (
              companyName && (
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
              )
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
                platform={activeSectionPlatform}
                currentUrl={currentUrl}
                partitionKey={activeSectionPartitionKey}
                partitionKeys={activeSectionPartitionKeys}
                tabTitle={activeSectionTitle}
              />
            )}

            {activeCategory === 'storage' && (
              <TabStorageSection
                platform={activeSectionPlatform}
                currentUrl={currentUrl}
                partitionKey={activeSectionPartitionKey}
                partitionKeys={activeSectionPartitionKeys}
                tabTitle={activeSectionTitle}
              />
            )}

            {activeCategory === 'security' && (
              <TabSecurityRadarSection
                platform={activeSectionPlatform}
                currentUrl={currentUrl}
                partitionKey={activeSectionPartitionKey}
                partitionKeys={activeSectionPartitionKeys}
                tabTitle={activeSectionTitle}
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
