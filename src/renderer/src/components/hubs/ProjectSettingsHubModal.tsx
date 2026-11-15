import React, { useState, useEffect, useMemo, useCallback } from 'react'
import type {
  DashboardProject,
  DashboardScheduleInterval,
  ProjectSource,
  ProjectWorkflowStatus
} from '../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../hooks/useDashboard'

export interface ProjectSettingsHubModalProps {
  open?: boolean
  project: DashboardProject
  activePlatform?: string | null
  onClose: () => void
  onSaved?: () => void
  onOpenDashboardRules?: () => void
}

type SettingsTab = 'schedules' | 'channels' | 'rules'

const SCHEDULE_INTERVAL_OPTIONS: Array<{
  value: DashboardScheduleInterval
  label: string
  sublabel: string
}> = [
  { value: 0.333, label: '20s', sublabel: 'Ultra-fast realtime polling' },
  { value: 0.5, label: '30s', sublabel: 'High frequency polling' },
  { value: 1, label: '1m', sublabel: 'Standard continuous polling' },
  { value: 5, label: '5m', sublabel: 'Balanced background polling' }
]

const cardBoxStyle: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.02)',
  border: '1px solid rgba(255, 255, 255, 0.06)',
  borderRadius: 10,
  padding: '16px 18px',
  display: 'flex'
}

export const ProjectSettingsHubModal: React.FC<ProjectSettingsHubModalProps> = ({
  open = true,
  project,
  activePlatform,
  onClose,
  onSaved,
  onOpenDashboardRules
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('schedules')
  const [workflowStatus, setWorkflowStatus] = useState<ProjectWorkflowStatus>(
    project.workflowStatus || 'active'
  )
  const [projectName, setProjectName] = useState(project.name || '')
  const [clientName, setClientName] = useState(project.clientName || '')
  const [muted, setMuted] = useState(Boolean(project.muted))

  const availablePlatforms = useMemo(() => {
    const list: string[] = []
    if (project.sources && project.sources.length > 0) {
      project.sources.forEach((s) => {
        if (s.platform && !list.includes(s.platform)) list.push(s.platform)
      })
    }
    if (activePlatform && activePlatform !== 'dashboard' && !list.includes(activePlatform)) {
      list.push(activePlatform)
    }
    if (list.length === 0) list.push('slack')
    return list
  }, [project.sources, activePlatform])

  const [selectedPlatform, setSelectedPlatform] = useState<string>(
    (activePlatform && activePlatform !== 'dashboard' && availablePlatforms.includes(activePlatform))
      ? activePlatform
      : availablePlatforms[0] || 'slack'
  )

  const activeSource = useMemo<ProjectSource | null>(() => {
    if (!project.sources || project.sources.length === 0) return null
    const match = project.sources.find((s) => s.platform === selectedPlatform)
    return match || project.sources[0] || null
  }, [project.sources, selectedPlatform])

  const [scheduleEnabled, setScheduleEnabled] = useState<boolean>(
    activeSource?.scheduleEnabled ?? true
  )
  const [scheduleInterval, setScheduleInterval] = useState<DashboardScheduleInterval>(
    activeSource?.scheduleIntervalMinutes ?? 0.5
  )
  const [engineMode, setEngineMode] = useState<'direct_api' | 'browser'>(
    activeSource?.engineMode || 'direct_api'
  )
  const [allowDms, setAllowDms] = useState<'inherit' | 'on' | 'off'>(
    activeSource?.allowDms || 'inherit'
  )
  const [hideFromDashboard, setHideFromDashboard] = useState<boolean>(
    Boolean(project.dashboardRules?.hideFromDashboard)
  )
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setWorkflowStatus(project.workflowStatus || 'active')
    setProjectName(project.name || '')
    setClientName(project.clientName || '')
    setMuted(Boolean(project.muted))
    setScheduleEnabled(activeSource?.scheduleEnabled ?? true)
    setScheduleInterval(activeSource?.scheduleIntervalMinutes ?? 0.5)
    setEngineMode(activeSource?.engineMode || 'direct_api')
    setAllowDms(activeSource?.allowDms || 'inherit')
    setHideFromDashboard(Boolean(project.dashboardRules?.hideFromDashboard))
  }, [project, activeSource])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSave = useCallback(async () => {
    setIsSaving(true)
    try {
      const existingSources = project.sources || []
      let updatedSources: ProjectSource[]

      if (existingSources.length === 0) {
        updatedSources = [
          {
            id: `src-${project.id}-${selectedPlatform}`,
            kind: 'token',
            workspaceId: project.teamId || project.id,
            workspaceName: project.name,
            platform: selectedPlatform as any,
            profileId: project.profileId,
            scheduleEnabled,
            scheduleIntervalMinutes: scheduleInterval,
            engineMode,
            engine: engineMode === 'browser' ? 'browser_dom' : 'direct_api',
            allowDms,
            status: 'connected',
            role: 'client',
            enabled: true,
            backfillDays: 7,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            channels: []
          }
        ]
      } else {
        const hasMatchingPlatform = existingSources.some((s) => s.platform === selectedPlatform)
        if (hasMatchingPlatform) {
          updatedSources = existingSources.map((s) => {
            if (s.platform === selectedPlatform) {
              return {
                ...s,
                scheduleEnabled,
                scheduleIntervalMinutes: scheduleInterval,
                engineMode,
                engine: (engineMode === 'browser' ? 'browser_dom' : 'direct_api') as 'direct_api' | 'browser_dom',
                allowDms,
                updatedAt: new Date().toISOString()
              }
            }
            return s
          })
        } else {
          updatedSources = [
            ...existingSources,
            {
              id: `src-${project.id}-${selectedPlatform}`,
              kind: 'token',
              workspaceId: existingSources[0]?.workspaceId || project.teamId || project.id,
              workspaceName: existingSources[0]?.workspaceName || project.name,
              platform: selectedPlatform as any,
              profileId: project.profileId,
              scheduleEnabled,
              scheduleIntervalMinutes: scheduleInterval,
              engineMode,
              engine: (engineMode === 'browser' ? 'browser_dom' : 'direct_api') as 'direct_api' | 'browser_dom',
              allowDms,
              status: 'connected',
              role: 'client',
              enabled: true,
              backfillDays: 7,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              channels: []
            }
          ]
        }
      }

      const updatedProject: DashboardProject = {
        ...project,
        name: projectName.trim() || project.name,
        clientName: clientName.trim() || project.clientName,
        workflowStatus,
        muted,
        sources: updatedSources.length > 0 ? updatedSources : undefined,
        dashboardRules: {
          ...(project.dashboardRules || {}),
          hideFromDashboard
        }
      }

      await useDashboardStore.getState().upsertProject(updatedProject)
      await useDashboardStore.getState().loadSnapshot()
      onSaved?.()
      onClose()
    } finally {
      setIsSaving(false)
    }
  }, [project, projectName, clientName, workflowStatus, muted, selectedPlatform, scheduleEnabled, scheduleInterval, engineMode, allowDms, hideFromDashboard, onSaved, onClose])

  if (!open) return null
  const channelsList = activeSource?.channels || []

  return (
    <div
      className="add-platform-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1300
      }}
      data-testid="project-settings-hub-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="add-platform-panel accounts-hub-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-settings-title"
        style={{
          width: 'min(980px, 94vw)',
          height: 'min(82vh, 680px)',
          maxHeight: 'min(82vh, 680px)',
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#f8fafc',
          background: '#0d0f17',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 12,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 22px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: '#131620'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: 'rgba(59, 130, 246, 0.15)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 22,
                flexShrink: 0
              }}
            >
              ⚙️
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2 id="project-settings-title" style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
                  {project.name}
                </h2>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#93c5fd', background: 'rgba(59, 130, 246, 0.15)', border: '1px solid rgba(59, 130, 246, 0.3)', padding: '2px 8px', borderRadius: 4 }}>
                  📁 Freelancer Project Card
                </span>
                <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#64748b', background: 'rgba(255, 255, 255, 0.04)', padding: '2px 6px', borderRadius: 4 }}>
                  {project.id}
                </span>
              </div>
              <div style={{ margin: '3px 0 0', fontSize: 12, color: '#94a3b8' }}>
                Client: <strong style={{ color: '#cbd5e1' }}>{project.clientName}</strong> · Scrape schedules, polling intervals, engine mode & channels
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              data-testid="workflow-status-toggle"
              onClick={() => setWorkflowStatus((prev) => (prev === 'active' ? 'stopped' : 'active'))}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 20,
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
                background: workflowStatus === 'active' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                color: workflowStatus === 'active' ? '#4ade80' : '#f87171',
                border: `1px solid ${workflowStatus === 'active' ? 'rgba(34, 197, 94, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`
              }}
            >
              <span>●</span>
              <span>{workflowStatus === 'active' ? 'Card Active' : 'Card Stopped'}</span>
            </button>

            <button
              type="button"
              data-testid="close-project-settings-btn"
              onClick={onClose}
              aria-label="Close Project Settings"
              title="Close"
              style={{
                fontSize: 18,
                width: 32,
                height: 32,
                borderRadius: 6,
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              ×
            </button>
          </div>
        </header>

        {/* Body */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Left Navigation */}
          <aside
            style={{
              width: 230,
              minWidth: 230,
              borderRight: '1px solid rgba(255, 255, 255, 0.08)',
              background: '#11131a',
              padding: '16px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', padding: '0 8px 6px' }}>
              Card Configuration
            </div>

            {(
              [
                { id: 'schedules', label: 'Schedules & Polling', icon: '⏱️', sub: 'Intervals & engine mode' },
                { id: 'channels', label: 'Monitored Channels', icon: '💬', sub: `${channelsList.length} channels` },
                { id: 'rules', label: 'Card Visibility & Rules', icon: '🛡️', sub: 'Dashboard overrides' }
              ] as const
            ).map((tab) => {
              const isSelected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`project-settings-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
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
                    fontSize: 12.5,
                    fontWeight: isSelected ? 650 : 500,
                    textAlign: 'left'
                  }}
                >
                  <span style={{ fontSize: 16 }}>{tab.icon}</span>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span>{tab.label}</span>
                    <span style={{ fontSize: 10, color: isSelected ? '#93c5fd' : '#64748b' }}>{tab.sub}</span>
                  </div>
                </button>
              )
            })}
          </aside>

          {/* Main Content */}
          <main style={{ flex: 1, padding: 24, minWidth: 0, display: 'flex', flexDirection: 'column', overflowY: 'auto', background: '#0d0f17', gap: 18 }}>
            {activeTab === 'schedules' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Platform Selector (if multiplatform) */}
                {availablePlatforms.length > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 0' }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                      Configure Platform:
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {availablePlatforms.map((plat) => {
                        const isPlatActive = selectedPlatform === plat
                        return (
                          <button
                            key={plat}
                            type="button"
                            data-testid={`project-settings-platform-${plat}`}
                            onClick={() => setSelectedPlatform(plat)}
                            style={{
                              padding: '5px 12px',
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 650,
                              cursor: 'pointer',
                              background: isPlatActive ? 'rgba(59, 130, 246, 0.25)' : 'rgba(255, 255, 255, 0.04)',
                              color: isPlatActive ? '#93c5fd' : '#94a3b8',
                              border: isPlatActive ? '1px solid rgba(59, 130, 246, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)',
                              textTransform: 'capitalize'
                            }}
                          >
                            {plat === 'slack' ? '⚡ Slack' : plat === 'whatsapp' ? '📱 WhatsApp' : plat === 'teams' ? '👥 Teams' : `🌐 ${plat}`}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* 1. Schedule Toggle */}
                <div style={{ ...cardBoxStyle, alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 650, color: '#f8fafc' }}>Auto-Scrape Schedule & Ingestion</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>Poll messages and unread events for this active freelancer card</div>
                  </div>
                  <button
                    type="button"
                    data-testid="schedule-enabled-toggle"
                    onClick={() => setScheduleEnabled((prev) => !prev)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: scheduleEnabled ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                      color: scheduleEnabled ? '#4ade80' : '#94a3b8',
                      border: scheduleEnabled ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                  >
                    {scheduleEnabled ? 'Schedule Enabled' : 'Schedule Paused'}
                  </button>
                </div>

                {/* 2. Intervals Selector */}
                <div style={{ ...cardBoxStyle, flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 650, color: '#f8fafc' }}>Polling Interval (Pacing & Refresh Frequency)</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>Configured heartbeat pacing for checking new inbound messages</div>
                    </div>
                    <span
                      data-testid="active-interval-badge"
                      style={{ fontSize: 11, fontWeight: 700, color: '#c084fc', background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.3)', padding: '3px 9px', borderRadius: 6 }}
                    >
                      {scheduleInterval < 1 ? `${Math.round(scheduleInterval * 60)}s` : `${scheduleInterval}m`} active
                    </span>
                  </div>

                  <div data-testid="schedule-interval-select" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                    {SCHEDULE_INTERVAL_OPTIONS.map((opt) => {
                      const isSelected = Math.abs(scheduleInterval - opt.value) < 0.01
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          data-testid={`schedule-interval-${opt.label}`}
                          onClick={() => setScheduleInterval(opt.value)}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '12px 10px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            background: isSelected ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                            border: isSelected ? '1px solid rgba(59, 130, 246, 0.5)' : '1px solid rgba(255, 255, 255, 0.06)'
                          }}
                        >
                          <span style={{ fontSize: 16, fontWeight: 700, color: isSelected ? '#93c5fd' : '#cbd5e1' }}>{opt.label}</span>
                          <span style={{ fontSize: 10, color: isSelected ? '#bfdbfe' : '#64748b', marginTop: 3 }}>{opt.sublabel}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 3. Engine Mode */}
                <div style={{ ...cardBoxStyle, flexDirection: 'column', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 650, color: '#f8fafc' }}>Ingestion & Dispatch Engine Mode</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>Execution pipeline for background scraping and replies</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <button
                      type="button"
                      data-testid="engine-mode-direct_api"
                      onClick={() => setEngineMode('direct_api')}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 12,
                        padding: 14,
                        borderRadius: 8,
                        cursor: 'pointer',
                        textAlign: 'left',
                        background: engineMode === 'direct_api' ? 'rgba(37, 99, 235, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                        border: engineMode === 'direct_api' ? '1px solid rgba(59, 130, 246, 0.5)' : '1px solid rgba(255, 255, 255, 0.06)'
                      }}
                    >
                      <span style={{ fontSize: 20 }}>⚡</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: engineMode === 'direct_api' ? '#93c5fd' : '#cbd5e1' }}>Direct API Mode (Fastest)</div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3, lineHeight: 1.3 }}>~150ms zero-DOM token requests. High-efficiency network polling.</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      data-testid="engine-mode-browser"
                      onClick={() => setEngineMode('browser')}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 12,
                        padding: 14,
                        borderRadius: 8,
                        cursor: 'pointer',
                        textAlign: 'left',
                        background: engineMode === 'browser' ? 'rgba(168, 85, 247, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                        border: engineMode === 'browser' ? '1px solid rgba(168, 85, 247, 0.5)' : '1px solid rgba(255, 255, 255, 0.06)'
                      }}
                    >
                      <span style={{ fontSize: 20 }}>🌐</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: engineMode === 'browser' ? '#c084fc' : '#cbd5e1' }}>Browser DOM Scraper</div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3, lineHeight: 1.3 }}>Full webview DOM automation. Emulates interactive user browsing.</div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'channels' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 650, color: '#f8fafc' }}>Monitored Channels ({channelsList.length})</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>Channels tracked for inbound asks and agent synthesis</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAllowDms((prev) => (prev === 'on' ? 'off' : 'on'))}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: allowDms === 'on' ? 'rgba(74, 222, 128, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                      color: allowDms === 'on' ? '#4ade80' : '#94a3b8',
                      border: '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                  >
                    DMs: {allowDms.toUpperCase()}
                  </button>
                </div>

                {channelsList.length === 0 ? (
                  <div style={{ padding: 32, textAlign: 'center', color: '#64748b', fontSize: 12.5, background: 'rgba(255, 255, 255, 0.02)', borderRadius: 8, border: '1px dashed rgba(255, 255, 255, 0.08)' }}>
                    No channels configured yet for this card. Log in to the workspace to discover channels.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 340, overflowY: 'auto' }}>
                    {channelsList.map((ch, idx) => (
                      <div key={ch.id || idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 8, background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span>{ch.isPrivate ? '🔒' : '#'}</span>
                          <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc' }}>{ch.name}</span>
                          {ch.isDm && <span style={{ fontSize: 9.5, padding: '1px 6px', borderRadius: 4, background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc' }}>Direct Message</span>}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 10, fontWeight: 650, padding: '2px 7px', borderRadius: 4, background: ch.agentRead ? 'rgba(74, 222, 128, 0.12)' : 'rgba(255, 255, 255, 0.04)', color: ch.agentRead ? '#4ade80' : '#64748b' }}>Read Monitored</span>
                          <span style={{ fontSize: 10, fontWeight: 650, padding: '2px 7px', borderRadius: 4, background: ch.agentWrite ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.04)', color: ch.agentWrite ? '#60a5fa' : '#64748b' }}>Write Enabled</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'rules' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ ...cardBoxStyle, alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 650, color: '#f8fafc' }}>Card Visibility on Dashboard Overview</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>When hidden, this card is archived from the main dashboard cards grid</div>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-hide-dashboard-btn"
                    onClick={() => setHideFromDashboard((prev) => !prev)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: hideFromDashboard ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.2)',
                      color: hideFromDashboard ? '#f87171' : '#4ade80',
                      border: hideFromDashboard ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(34, 197, 94, 0.4)'
                    }}
                  >
                    {hideFromDashboard ? 'Card Hidden' : 'Card Visible'}
                  </button>
                </div>

                <div style={{ ...cardBoxStyle, alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 650, color: '#f8fafc' }}>Mute Desktop Notifications</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>Silence audio chimes and OS desktop banners for events on this card</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMuted((prev) => !prev)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: muted ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                      color: muted ? '#fbbf24' : '#94a3b8',
                      border: '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                  >
                    {muted ? 'Muted' : 'Unmuted'}
                  </button>
                </div>

                {onOpenDashboardRules && (
                  <div style={{ ...cardBoxStyle, alignItems: 'center', justifyContent: 'space-between', background: 'rgba(99, 102, 241, 0.08)', border: '1px solid rgba(99, 102, 241, 0.25)' }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 650, color: '#a5b4fc' }}>Advanced Dashboard Rules & Visibility Hub</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>Customize activity feeds, attention alerts & decision vault rules</div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenDashboardRules}
                      style={{ padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 650, cursor: 'pointer', background: 'rgba(99, 102, 241, 0.25)', color: '#c7d2fe', border: '1px solid rgba(99, 102, 241, 0.4)' }}
                    >
                      🎛️ Open Dashboard Edit
                    </button>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>

        {/* Footer */}
        <footer
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 22px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            background: '#11131a'
          }}
        >
          <div style={{ fontSize: 11.5, color: '#64748b' }}>
            Instant update: Changes synchronize directly to active card state
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              style={{ padding: '7px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: 'rgba(255, 255, 255, 0.05)', color: '#cbd5e1', border: '1px solid rgba(255, 255, 255, 0.1)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="save-project-settings-btn"
              onClick={() => void handleSave()}
              disabled={isSaving}
              style={{
                padding: '7px 18px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                cursor: isSaving ? 'not-allowed' : 'pointer',
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                color: '#ffffff',
                border: '1px solid #3b82f6',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
              }}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
