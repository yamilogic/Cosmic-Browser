import React from "react"
import type { DashboardProject, ProjectSource } from "../../../../../shared/dashboard-contract"
import { DASHBOARD_SCHEDULE_INTERVALS } from "../../../../../shared/dashboard-contract"
import type { Profile } from "../../../../../shared/types"
import { SourceStatusBadge } from "../sources"

export interface SourcesTabProps {
  project: DashboardProject
  profiles: Profile[]
  sourceNotice: string | null
  setSourceNotice: (s: string | null) => void
  scrapingSourceId: string | null
  setLogsOpen: (open: boolean) => void
  setCardAddModalOpen: (open: boolean) => void
  setCardAddModalTab: (tab: "global" | "my" | "client") => void
  setPickerSourceId: (id: string | null) => void
  setControlSourceId: (id: string | null) => void
  handleToggleSourceEnabled: (sourceId: string, currentEnabled: boolean) => Promise<void>
  handleScrapeSource: (sourceId: string) => Promise<void>
  handleRemoveSource: (sourceId: string) => Promise<void>
  handleUpdateSourceSettings: (sourceId: string, patch: Partial<ProjectSource>) => Promise<void>
  handleScrapeWorkspaceDirect: (profileId: string, teamId: string, teamName: string, role: "client" | "ours") => Promise<void>
  handleAddWorkspaceSourceDirect: (profileId: string, teamId: string, teamName: string, role: "client" | "ours") => Promise<string>
  handleToggleChannelPermission: (sourceId: string, channelId: string, tier: "dash" | "read" | "write" | "auto_reply", currentValue: boolean) => Promise<void>
}

export function SourcesTab({
  project,
  profiles,
  sourceNotice,
  setSourceNotice: _setSourceNotice,
  scrapingSourceId,
  setLogsOpen,
  setCardAddModalOpen: _setCardAddModalOpen,
  setCardAddModalTab: _setCardAddModalTab,
  setPickerSourceId,
  setControlSourceId,
  handleToggleSourceEnabled,
  handleScrapeSource,
  handleRemoveSource,
  handleUpdateSourceSettings,
  handleScrapeWorkspaceDirect,
  handleAddWorkspaceSourceDirect: _handleAddWorkspaceSourceDirect,
  handleToggleChannelPermission
}: SourcesTabProps): React.JSX.Element {
  return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <section className="ws-settings-section">
                <header className="ws-settings-head">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h4>Connected Sources</h4>
                      <p>Active token and passive browser automation sources feeding this project.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="dash-subtle"
                        onClick={() => setLogsOpen(true)}
                        style={{ fontSize: 13, padding: '6px 12px' }}
                      >
                        📋 View Run Logs
                      </button>
                    </div>
                  </div>
                </header>

                {sourceNotice && (
                  <div style={{ padding: '8px 12px', background: 'rgba(34, 197, 94, 0.1)', color: '#4ade80', borderRadius: 6, fontSize: 13 }}>
                    {sourceNotice}
                  </div>
                )}

                {/* 1. GLOBAL ACCOUNTS & WORKSPACES */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 15 }}>🌐</span>
                      <h5 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
                        Global Accounts &amp; Workspaces
                      </h5>
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Available across all profiles (Slack, Custom Links)
                    </span>
                  </div>

                  {(() => {
                    const globalProfiles = profiles.filter(
                      (p) => p.isGlobalProfile || p.accountScope === 'global' || p.accountScope === 'both'
                    )
                    const hasAny = globalProfiles.some(
                      (p) => (p.apps?.slack?.availableWorkspaces?.length ?? 0) > 0 || (p.customLinks?.length ?? 0) > 0
                    )
                    if (!hasAny) {
                      return (
                        <div style={{ padding: 14, border: '1px dashed var(--border)', borderRadius: 8, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>
                          No connected Slack workspaces or links found in global profiles.
                        </div>
                      )
                    }

                    return globalProfiles.map((p) => {
                      const pName = p.customName || p.displayName
                      const slackWorkspaces = p.apps?.slack?.availableWorkspaces ?? []
                      const customLinks = p.customLinks ?? []
                      if (slackWorkspaces.length === 0 && customLinks.length === 0) return null

                      return (
                        <div
                          key={`global-${p.id}`}
                          style={{
                            background: 'rgba(0, 0, 0, 0.2)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            borderRadius: 8,
                            padding: 12,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 10
                          }}
                        >
                          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-faint, #94a3b8)' }}>
                            👤 {pName}
                          </div>

                          {slackWorkspaces.map((gw) => {
                            const existingSource = (project.sources ?? []).find(
                              (s) => s.workspaceId === gw.teamId && (s.profileId === p.id || !s.profileId)
                            )
                            const isAttached = Boolean(existingSource)
                            const isActive = isAttached && existingSource?.enabled !== false
                            const isScraping = scrapingSourceId === existingSource?.id

                            return (
                              <div
                                key={`gw-${p.id}-${gw.teamId}`}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '10px 14px',
                                  background: 'var(--surface)',
                                  border: `1px solid ${isActive ? 'rgba(99, 102, 241, 0.3)' : 'var(--border)'}`,
                                  borderRadius: 6
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <span style={{ fontSize: 14 }}>🏢</span>
                                  <div>
                                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)' }}>
                                      {gw.teamName}
                                    </div>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                      Slack Workspace · ID: {gw.teamId}
                                    </div>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  {isAttached ? (
                                    <>
                                      <button
                                        type="button"
                                        className="dash-subtle"
                                        disabled={!isActive || isScraping}
                                        style={{
                                          fontSize: 12,
                                          padding: '4px 10px',
                                          color: isActive ? '#4ade80' : 'var(--text-muted)',
                                          cursor: isActive && !isScraping ? 'pointer' : 'not-allowed'
                                        }}
                                        onClick={() => existingSource && void handleScrapeSource(existingSource.id)}
                                        title={`Scrape messages from ${gw.teamName}`}
                                      >
                                        {isScraping ? '⏳ Scraping…' : '🕷 Scrape'}
                                      </button>
                                      <button
                                        type="button"
                                        style={{
                                          fontSize: 12,
                                          padding: '4px 10px',
                                          borderRadius: 4,
                                          border: `1px solid ${isActive ? '#22c55e' : '#64748b'}`,
                                          background: isActive ? 'rgba(34, 197, 94, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                                          color: isActive ? '#4ade80' : '#94a3b8',
                                          fontWeight: 600,
                                          cursor: 'pointer'
                                        }}
                                        onClick={() => existingSource && void handleToggleSourceEnabled(existingSource.id, existingSource.enabled !== false)}
                                      >
                                        {isActive ? '● Active' : '○ Inactive'}
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      className="dash-subtle"
                                      style={{
                                        fontSize: 12,
                                        padding: '4px 10px',
                                        color: '#60a5fa',
                                        border: '1px solid rgba(96, 165, 250, 0.3)',
                                        borderRadius: 4
                                      }}
                                      onClick={() => void handleScrapeWorkspaceDirect(p.id, gw.teamId, gw.teamName, 'client')}
                                    >
                                      + Attach &amp; Scrape
                                    </button>
                                  )}
                                </div>
                              </div>
                            )
                          })}

                          {customLinks.map((link) => (
                            <div
                              key={`link-${p.id}-${link.id}`}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '8px 14px',
                                background: 'var(--surface)',
                                border: '1px solid var(--border)',
                                borderRadius: 6
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <span style={{ fontSize: 14 }}>🔗</span>
                                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>
                                  {link.name}
                                </div>
                              </div>
                              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Custom Link</span>
                            </div>
                          ))}
                        </div>
                      )
                    })
                  })()}
                </div>

                {/* 2. MY ACCOUNTS & 3. CLIENT ACCOUNTS (Attached Card Sources) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 15 }}>💼</span>
                      <h5 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
                        Attached Card Sources (My Accounts &amp; Client Accounts)
                      </h5>
                    </div>
                  </div>

                  {(!project.sources || project.sources.length === 0) && (
                    <div style={{ padding: 14, border: '1px dashed var(--border)', borderRadius: 8, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>
                      Using default project token connection ({project.tokenSource}).
                    </div>
                  )}

                  {(project.sources ?? []).map((src) => {
                    const isActive = src.enabled !== false
                    const isScraping = scrapingSourceId === src.id

                    return (
                      <div key={src.id} style={{ display: 'flex', flexDirection: 'column' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '12px 16px',
                            border: '1px solid var(--border)',
                            borderRadius: 8,
                            background: 'var(--surface)'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <SourceStatusBadge status={src.status ?? 'connected'} lastReadAt={src.lastReadAt} />
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span>{src.role === 'ours' ? '👤 [My Account]' : '💼 [Client Account]'}</span>
                                <span>{src.workspaceName || src.workspaceId}</span>
                              </div>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                {src.kind === 'browser' ? 'Browser session' : 'Token'} · {src.channels.length} channels monitored
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            {src.kind === 'browser' ? (
                              <>
                                <button
                                  type="button"
                                  style={{
                                    fontSize: 12,
                                    padding: '4px 10px',
                                    borderRadius: 6,
                                    border: `1px solid ${src.scheduleEnabled ? 'rgba(34, 197, 94, 0.4)' : 'rgba(255, 255, 255, 0.15)'}`,
                                    background: src.scheduleEnabled ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                                    color: src.scheduleEnabled ? '#4ade80' : '#94a3b8',
                                    fontWeight: 650,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4
                                  }}
                                  onClick={() =>
                                    void handleUpdateSourceSettings(src.id, {
                                      scheduleEnabled: !src.scheduleEnabled,
                                      scheduleIntervalMinutes: src.scheduleIntervalMinutes ?? 15
                                    })
                                  }
                                  title={src.scheduleEnabled ? 'Click to turn off scheduled background scraping' : 'Click to turn on scheduled background scraping'}
                                >
                                  ⏱ Schedule: {src.scheduleEnabled ? 'ON' : 'OFF'}
                                </button>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: 6, padding: '2px 6px' }}>
                                  <span style={{ fontSize: 11, color: '#94a3b8' }}>Every</span>
                                  <select
                                    value={src.scheduleIntervalMinutes ?? 15}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      color: '#cbd5e1',
                                      fontSize: 12,
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      padding: '2px 0'
                                    }}
                                    onChange={(e) =>
                                      void handleUpdateSourceSettings(src.id, {
                                        scheduleIntervalMinutes: Number(
                                          e.target.value
                                        ) as ProjectSource['scheduleIntervalMinutes']
                                      })
                                    }
                                  >
                                    {DASHBOARD_SCHEDULE_INTERVALS.map((m) => (
                                      <option key={m} value={m} style={{ background: '#0f172a', color: '#fff' }}>
                                        {m < 1 ? `${Math.round(m * 60)}s` : `${m}m`}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <button
                                  type="button"
                                  className="dash-subtle"
                                  style={{ fontSize: 12, padding: '4px 10px' }}
                                  onClick={() => setPickerSourceId(src.id)}
                                  title="Discover the sidebar and choose exactly which channels this card reads"
                                >
                                  ☑ Channels ({src.channels.filter((c) => c.enabled !== false).length})
                                </button>
                                <button
                                  type="button"
                                  className="dash-subtle"
                                  style={{ fontSize: 12, padding: '4px 10px' }}
                                  onClick={() => setControlSourceId(src.id)}
                                  title="Open 3-tier Channel Matrix & Permissions"
                                >
                                  ⚙️ Matrix &amp; Agent
                                </button>
                              </>
                            ) : null}
                            {/* Scrape button for all supported browser workspaces (Slack, Teams, WhatsApp) */}
                            {src.kind === 'browser' ? (
                              <button
                                type="button"
                                className="dash-subtle"
                                disabled={isScraping || !isActive}
                                style={{
                                  fontSize: 12,
                                  padding: '4px 10px',
                                  color: isActive ? '#4ade80' : 'var(--text-muted)',
                                  cursor: isActive && !isScraping ? 'pointer' : 'not-allowed'
                                }}
                                onClick={() => void handleScrapeSource(src.id)}
                                title="Scrape the selected channels (with 2-minute delta buffer)"
                              >
                                {isScraping ? '⏳ Scraping…' : '🕷 Scrape Now'}
                              </button>
                            ) : null}
                            <button
                              type="button"
                              style={{
                                fontSize: 12,
                                padding: '4px 10px',
                                borderRadius: 4,
                                border: `1px solid ${isActive ? '#22c55e' : '#64748b'}`,
                                background: isActive ? 'rgba(34, 197, 94, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                                color: isActive ? '#4ade80' : '#94a3b8',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                              onClick={() => void handleToggleSourceEnabled(src.id, isActive)}
                            >
                              {isActive ? '● Active' : '○ Inactive'}
                            </button>
                            <button
                              type="button"
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--danger)',
                                fontSize: 12,
                                cursor: 'pointer',
                                padding: '4px 8px'
                              }}
                              onClick={() => void handleRemoveSource(src.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {/* Per-source scrape policy (DMs, backfill, people) */}
                        {src.kind === 'browser' && (
                          <div
                            style={{
                              marginTop: 6,
                              padding: '10px 14px',
                              background: 'rgba(255, 255, 255, 0.02)',
                              border: '1px solid var(--border)',
                              borderRadius: 8,
                              display: 'flex',
                              gap: 14,
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              fontSize: 12
                            }}
                          >
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              Engine
                              <select
                                value={src.engine ?? 'direct_api'}
                                onChange={(e) =>
                                  void handleUpdateSourceSettings(src.id, {
                                    engine: e.target.value as 'direct_api' | 'browser_dom'
                                  })
                                }
                                style={{ background: '#0f172a', color: '#fff', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 6px' }}
                              >
                                <option value="direct_api">⚡ Direct API (~150ms)</option>
                                <option value="browser_dom">🌐 Browser DOM</option>
                              </select>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              DMs
                              <select
                                value={src.allowDms ?? 'inherit'}
                                onChange={(e) =>
                                  void handleUpdateSourceSettings(src.id, {
                                    allowDms: e.target.value as ProjectSource['allowDms']
                                  })
                                }
                              >
                                <option value="inherit">Inherit global</option>
                                <option value="on">Include</option>
                                <option value="off">Exclude</option>
                              </select>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              Backfill
                              <select
                                value={src.backfillHours ?? 6}
                                onChange={(e) =>
                                  void handleUpdateSourceSettings(src.id, {
                                    backfillHours: Number(e.target.value)
                                  })
                                }
                              >
                                {[
                                  { h: 1, label: '1h' },
                                  { h: 3, label: '3h' },
                                  { h: 6, label: '6h' },
                                  { h: 12, label: '12h' },
                                  { h: 24, label: '24h (1d)' },
                                  { h: 72, label: '3d' },
                                  { h: 168, label: '7d' },
                                  { h: 336, label: '14d' },
                                  { h: 720, label: '30d' },
                                  { h: 0, label: 'All History' }
                                ].map(({ h, label }) => (
                                  <option key={h} value={h}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 220 }}>
                              People
                              <input
                                type="text"
                                defaultValue={(src.selectedPeople ?? []).join(', ')}
                                placeholder="Everyone (comma-separated names)"
                                style={{ flex: 1, minWidth: 150 }}
                                onBlur={(e) => {
                                  const people = e.target.value
                                    .split(',')
                                    .map((name) => name.trim())
                                    .filter(Boolean)
                                  void handleUpdateSourceSettings(src.id, {
                                    selectedPeople: people.length > 0 ? people : undefined
                                  })
                                }}
                              />
                            </label>
                            {src.lastScrapeStatus ? (
                              <span
                                style={{
                                  fontSize: 11,
                                  padding: '2px 8px',
                                  borderRadius: 10,
                                  background:
                                    src.lastScrapeStatus === 'success'
                                      ? 'rgba(34, 197, 94, 0.15)'
                                      : src.lastScrapeStatus === 'error'
                                        ? 'rgba(239, 68, 68, 0.15)'
                                        : 'rgba(251, 191, 36, 0.15)',
                                  color:
                                    src.lastScrapeStatus === 'success'
                                      ? '#4ade80'
                                      : src.lastScrapeStatus === 'error'
                                        ? '#f87171'
                                        : '#fbbf24'
                                }}
                                title={src.lastScrapeError ?? ''}
                              >
                                last: {src.lastScrapeStatus}
                              </span>
                            ) : null}
                          </div>
                        )}

                        {/* Discovered Channels Checklist for Browser Source */}
                        {src.kind === 'browser' && src.channels && src.channels.length > 0 && (
                          <div
                            style={{
                              marginTop: -4,
                              marginBottom: 8,
                              padding: '12px 16px',
                              background: 'rgba(255, 255, 255, 0.02)',
                              borderRadius: '0 0 8px 8px',
                              border: '1px solid var(--border)',
                              borderTop: 'none'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>
                                  Monitored Channels ({src.channels.filter((c) => c.enabled !== false).length}/{src.channels.length} active)
                                </span>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                  Auto-discovered public &amp; private locked channels
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setControlSourceId(src.id)}
                                style={{
                                  fontSize: 11,
                                  padding: '3px 8px',
                                  background: 'rgba(99, 102, 241, 0.15)',
                                  border: '1px solid rgba(99, 102, 241, 0.4)',
                                  color: '#a5b4fc',
                                  borderRadius: 4,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4
                                }}
                              >
                                <span>⚙️</span>
                                <span>Full Matrix &amp; Permissions</span>
                              </button>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 6 }}>
                              {src.channels.map((ch) => (
                                <div
                                  key={ch.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 6,
                                    fontSize: 12,
                                    padding: '5px 8px',
                                    background: 'rgba(255, 255, 255, 0.03)',
                                    border: '1px solid var(--border)',
                                    borderRadius: 6
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0, flex: 1 }}>
                                    <span style={{ fontSize: 11, opacity: 0.8 }}>
                                      {ch.isDm || ch.kind === 'dm'
                                        ? '💬'
                                        : ch.isPrivate || ch.kind === 'private'
                                          ? '🔒'
                                          : '#'}
                                    </span>
                                    <span
                                      style={{
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        fontWeight: 500,
                                        color:
                                          ch.enabled !== false || ch.agentRead || ch.agentWrite
                                            ? 'var(--text)'
                                            : 'var(--text-muted)'
                                      }}
                                      title={ch.name || ch.id}
                                    >
                                      {ch.name || ch.id}
                                    </span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleChannelPermission(src.id, ch.id, 'dash', ch.enabled !== false)}
                                      title="Toggle Dashboard Scrape monitoring"
                                      style={{
                                        padding: '2px 5px',
                                        fontSize: 10,
                                        borderRadius: 3,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        border: `1px solid ${ch.enabled !== false ? '#8b5cf6' : 'rgba(255,255,255,0.1)'}`,
                                        background: ch.enabled !== false ? 'rgba(139, 92, 246, 0.25)' : 'transparent',
                                        color: ch.enabled !== false ? '#c4b5fd' : 'var(--text-muted)'
                                      }}
                                    >
                                      📊 Dash
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleChannelPermission(src.id, ch.id, 'read', Boolean(ch.agentRead))}
                                      title="Toggle Agent Read context permission"
                                      style={{
                                        padding: '2px 5px',
                                        fontSize: 10,
                                        borderRadius: 3,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        border: `1px solid ${ch.agentRead ? '#10b981' : 'rgba(255,255,255,0.1)'}`,
                                        background: ch.agentRead ? 'rgba(16, 185, 129, 0.25)' : 'transparent',
                                        color: ch.agentRead ? '#6ee7b7' : 'var(--text-muted)'
                                      }}
                                    >
                                      🤖 Read
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleChannelPermission(src.id, ch.id, 'write', Boolean(ch.agentWrite))}
                                      title="Toggle Agent Write permission (autonomous Slack posting)"
                                      style={{
                                        padding: '2px 5px',
                                        fontSize: 10,
                                        borderRadius: 3,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        border: `1px solid ${ch.agentWrite ? '#f59e0b' : 'rgba(255,255,255,0.1)'}`,
                                        background: ch.agentWrite ? 'rgba(245, 158, 11, 0.25)' : 'transparent',
                                        color: ch.agentWrite ? '#fcd34d' : 'var(--text-muted)'
                                      }}
                                    >
                                      ✍️ Write
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleChannelPermission(src.id, ch.id, 'auto_reply', Boolean(ch.autoReply))}
                                      title="Toggle Real-Time Auto-Reply authorization"
                                      style={{
                                        padding: '2px 5px',
                                        fontSize: 10,
                                        borderRadius: 3,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        border: `1px solid ${ch.autoReply ? '#06b6d4' : 'rgba(255,255,255,0.1)'}`,
                                        background: ch.autoReply ? 'rgba(6, 182, 212, 0.25)' : 'transparent',
                                        color: ch.autoReply ? '#67e8f9' : 'var(--text-muted)'
                                      }}
                                    >
                                      ⚡ Reply
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            </div>
  )
}
