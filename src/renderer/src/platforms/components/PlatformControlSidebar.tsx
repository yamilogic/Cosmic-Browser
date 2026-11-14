import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  DashboardProject,
  ProjectSource,
  ProjectSourceChannel,
  ProjectSourceSelectionMode
} from '../../../../shared/dashboard-contract'
import { AppIcon } from '../../components/AppIcon'
import { useDashboardStore } from '../../hooks/useDashboard'
import { ScrapeLogExplorer } from '../../components/dashboard/RunLogsModal'

export interface PlatformControlSidebarProps {
  open: boolean
  platform: 'slack' | 'teams' | 'whatsapp'
  project: DashboardProject
  source: ProjectSource
  onClose: () => void
  onReauthenticate: () => void
  onSaved?: () => void
  initialWidth?: number
}

type ControlTab = 'channels' | 'schedules' | 'logs'

function kindBadge(channel: ProjectSourceChannel): { label: string; color: string } {
  if (channel.isDm || channel.kind === 'dm') return { label: 'DM', color: '#a855f7' }
  if (channel.isPrivate || channel.kind === 'private') return { label: 'Private', color: '#f59e0b' }
  return { label: 'Public', color: '#3b82f6' }
}

export const PlatformControlSidebar: React.FC<PlatformControlSidebarProps> = ({
  open,
  platform,
  project,
  source,
  onClose,
  onReauthenticate,
  onSaved,
  initialWidth = 360
}) => {
  const syncNow = useDashboardStore((s) => s.syncNow)
  const updateSource = useDashboardStore((s) => s.updateSource)
  const loadSnapshot = useDashboardStore((s) => s.loadSnapshot)
  const discoverSourceChannels = useDashboardStore((s) => s.discoverSourceChannels)

  const [width, setWidth] = useState(initialWidth)
  const [activeTab, setActiveTab] = useState<ControlTab>('channels')
  const [channelSearch, setChannelSearch] = useState('')
  const [channels, setChannels] = useState<ProjectSourceChannel[]>(source.channels ?? [])
  const [channelsLoading, setChannelsLoading] = useState(false)
  const [savingChannels, setSavingChannels] = useState(false)
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null)
  const [channelsError, setChannelsError] = useState<string | null>(null)

  // 4-tier stacked permissions sets
  const [selectedDashboard, setSelectedDashboard] = useState<Set<string>>(
    () => new Set((source.channels ?? []).filter((c) => c.enabled !== false).map((c) => c.id))
  )
  const [selectedAgentRead, setSelectedAgentRead] = useState<Set<string>>(
    () => new Set((source.channels ?? []).filter((c) => c.agentRead !== false).map((c) => c.id))
  )
  const [selectedAgentWrite, setSelectedAgentWrite] = useState<Set<string>>(
    () => new Set((source.channels ?? []).filter((c) => c.agentWrite === true).map((c) => c.id))
  )
  const [selectedAutoReply, setSelectedAutoReply] = useState<Set<string>>(
    () => new Set((source.channels ?? []).filter((c) => c.autoReply === true).map((c) => c.id))
  )
  const [selectionMode, setSelectionMode] = useState<ProjectSourceSelectionMode>(
    source.selectionMode ?? 'include'
  )

  // Schedule states
  const [scheduleEnabled, setScheduleEnabled] = useState(source.scheduleEnabled ?? true)
  const [intervalMinutes, setIntervalMinutes] = useState<number>(source.scheduleIntervalMinutes ?? 15)
  const [scrapeEngine, setScrapeEngine] = useState<'direct_api' | 'browser'>(
    source.engineMode ?? 'direct_api'
  )
  const [savingSchedule, setSavingSchedule] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)

  // Sync state if source changes
  useEffect(() => {
    setChannels(source.channels ?? [])
    setSelectedDashboard(
      new Set((source.channels ?? []).filter((c) => c.enabled !== false).map((c) => c.id))
    )
    setSelectedAgentRead(
      new Set((source.channels ?? []).filter((c) => c.agentRead !== false).map((c) => c.id))
    )
    setSelectedAgentWrite(
      new Set((source.channels ?? []).filter((c) => c.agentWrite === true).map((c) => c.id))
    )
    setSelectedAutoReply(
      new Set((source.channels ?? []).filter((c) => c.autoReply === true).map((c) => c.id))
    )
    setSelectionMode(source.selectionMode ?? 'include')
    setScheduleEnabled(source.scheduleEnabled ?? true)
    setIntervalMinutes(source.scheduleIntervalMinutes ?? 15)
    setScrapeEngine(source.engineMode ?? 'direct_api')
  }, [source])

  // Drag-to-resize handle logic
  const isDraggingRef = useRef(false)
  const startXRef = useRef(0)
  const startWidthRef = useRef(width)

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      isDraggingRef.current = true
      startXRef.current = e.clientX
      startWidthRef.current = width
      document.body.classList.add('is-resizing-sidebar')

      const handleMouseMove = (moveEvent: MouseEvent): void => {
        if (!isDraggingRef.current) return
        const delta = startXRef.current - moveEvent.clientX
        const newWidth = Math.min(Math.max(startWidthRef.current + delta, 260), 650)
        setWidth(newWidth)
      }

      const handleMouseUp = (): void => {
        isDraggingRef.current = false
        document.body.classList.remove('is-resizing-sidebar')
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
      }

      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    },
    [width]
  )

  const handleRefreshChannels = async (): Promise<void> => {
    setChannelsLoading(true)
    setChannelsError(null)
    try {
      const res = await discoverSourceChannels({
        projectId: project.id,
        sourceId: source.id
      })
      if (res.channels) {
        setChannels(res.channels)
        setSelectedDashboard(new Set(res.channels.filter((c) => c.enabled !== false).map((c) => c.id)))
        setSelectedAgentRead(new Set(res.channels.filter((c) => c.agentRead !== false).map((c) => c.id)))
        setSelectedAgentWrite(new Set(res.channels.filter((c) => c.agentWrite === true).map((c) => c.id)))
        setSelectedAutoReply(new Set(res.channels.filter((c) => c.autoReply === true).map((c) => c.id)))
        setSyncFeedback(`Discovered ${res.channels.length} channels.`)
        setTimeout(() => setSyncFeedback(null), 3000)
      }
    } catch (err) {
      setChannelsError(err instanceof Error ? err.message : 'Failed to discover channels')
    } finally {
      setChannelsLoading(false)
    }
  }

  const handleSaveChannels = async (): Promise<void> => {
    setSavingChannels(true)
    setChannelsError(null)
    try {
      const updatedChannels: ProjectSourceChannel[] = channels.map((c) => ({
        ...c,
        enabled: selectedDashboard.has(c.id),
        agentRead: selectedAgentRead.has(c.id),
        agentWrite: selectedAgentWrite.has(c.id),
        autoReply: selectedAutoReply.has(c.id)
      }))

      await updateSource({
        projectId: project.id,
        sourceId: source.id,
        patch: {
          channels: updatedChannels,
          selectionMode,
          channelsReviewedAt: new Date().toISOString()
        }
      })
      await loadSnapshot()
      onSaved?.()
      setSyncFeedback('Channel permissions saved successfully.')
      setTimeout(() => setSyncFeedback(null), 3000)
    } catch (err) {
      setChannelsError(err instanceof Error ? err.message : 'Failed to save channels')
    } finally {
      setSavingChannels(false)
    }
  }

  const handleSaveSchedule = async (enabled: boolean, interval: number, engine: 'direct_api' | 'browser'): Promise<void> => {
    setSavingSchedule(true)
    setScheduleEnabled(enabled)
    setIntervalMinutes(interval)
    setScrapeEngine(engine)
    try {
      await updateSource({
        projectId: project.id,
        sourceId: source.id,
        patch: {
          scheduleEnabled: enabled,
          scheduleIntervalMinutes: interval as any,
          engineMode: engine as any
        }
      })
      await loadSnapshot()
      onSaved?.()
      setSyncFeedback('Schedule updated.')
      setTimeout(() => setSyncFeedback(null), 2500)
    } catch (err) {
      setChannelsError(err instanceof Error ? err.message : 'Failed to save schedule')
    } finally {
      setSavingSchedule(false)
    }
  }

  const handleTriggerSync = async (): Promise<void> => {
    setIsSyncing(true)
    try {
      await syncNow(project.id)
      setSyncFeedback('Sync initiated.')
      setTimeout(() => setSyncFeedback(null), 3000)
    } catch (err) {
      setChannelsError(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      setIsSyncing(false)
    }
  }

  const filteredChannels = useMemo(() => {
    if (!channelSearch.trim()) return channels
    const query = channelSearch.toLowerCase()
    return channels.filter((c) => c.name.toLowerCase().includes(query) || (c.topic && c.topic.toLowerCase().includes(query)))
  }, [channels, channelSearch])

  const toggleAllVisible = (field: 'dash' | 'read' | 'write' | 'reply', value: boolean): void => {
    const ids = filteredChannels.map((c) => c.id)
    if (field === 'dash') {
      setSelectedDashboard((prev) => {
        const next = new Set(prev)
        ids.forEach((id) => (value ? next.add(id) : next.delete(id)))
        return next
      })
    } else if (field === 'read') {
      setSelectedAgentRead((prev) => {
        const next = new Set(prev)
        ids.forEach((id) => (value ? next.add(id) : next.delete(id)))
        return next
      })
    } else if (field === 'write') {
      setSelectedAgentWrite((prev) => {
        const next = new Set(prev)
        ids.forEach((id) => (value ? next.add(id) : next.delete(id)))
        return next
      })
    } else if (field === 'reply') {
      setSelectedAutoReply((prev) => {
        const next = new Set(prev)
        ids.forEach((id) => (value ? next.add(id) : next.delete(id)))
        return next
      })
    }
  }

  if (!open) return null

  const platformTitle =
    platform === 'teams'
      ? 'Microsoft Teams'
      : platform === 'whatsapp'
        ? 'WhatsApp Web'
        : 'Slack Workspace'

  const iconAppId = platform === 'teams' ? 'teams' : platform === 'whatsapp' ? 'whatsapp' : 'slack'

  return (
    <aside
      className="platform-control-sidebar"
      style={{
        width: `${width}px`,
        minWidth: '260px',
        maxWidth: '650px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: '#161922',
        borderLeft: '1px solid #282e39',
        color: '#e6edf3',
        fontSize: '12px',
        position: 'relative',
        flexShrink: 0,
        zIndex: 10,
        userSelect: 'none'
      }}
      aria-label={`${platformTitle} Control Sidebar`}
    >
      {/* Drag handle on left edge */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          position: 'absolute',
          top: 0,
          left: -4,
          width: 8,
          height: '100%',
          cursor: 'col-resize',
          zIndex: 20
        }}
        title="Drag to resize control sidebar"
      />

      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          borderBottom: '1px solid #282e39',
          background: '#1a1e28'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <AppIcon appId={iconAppId} size={18} />
          <div style={{ minWidth: 0, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontWeight: 650, fontSize: 13, color: '#f0f6fc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {platformTitle}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 10,
                  fontWeight: 600,
                  color: '#3fb950',
                  background: 'rgba(63, 185, 80, 0.15)',
                  padding: '1px 6px',
                  borderRadius: 10
                }}
              >
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#3fb950' }} />
                Connected
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#8b949e', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {project.teamName || project.name || 'Workspace'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#8b949e',
            fontSize: 15,
            cursor: 'pointer',
            padding: '4px 6px',
            borderRadius: 4,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          title="Close control sidebar"
          aria-label="Close sidebar"
        >
          ✕
        </button>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid #282e39',
          background: '#141720',
          padding: '0 8px'
        }}
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'channels'}
          onClick={() => setActiveTab('channels')}
          style={{
            padding: '8px 10px',
            fontSize: 11,
            fontWeight: activeTab === 'channels' ? 650 : 500,
            color: activeTab === 'channels' ? '#58a6ff' : '#8b949e',
            borderBottom: activeTab === 'channels' ? '2px solid #58a6ff' : '2px solid transparent',
            background: 'transparent',
            borderTop: 'none',
            borderLeft: 'none',
            borderRight: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 5
          }}
        >
          <span>Channels</span>
          <span style={{ fontSize: 10, background: 'rgba(255,255,255,0.08)', padding: '1px 5px', borderRadius: 8 }}>
            {channels.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'schedules'}
          onClick={() => setActiveTab('schedules')}
          style={{
            padding: '8px 10px',
            fontSize: 11,
            fontWeight: activeTab === 'schedules' ? 650 : 500,
            color: activeTab === 'schedules' ? '#58a6ff' : '#8b949e',
            borderBottom: activeTab === 'schedules' ? '2px solid #58a6ff' : '2px solid transparent',
            background: 'transparent',
            borderTop: 'none',
            borderLeft: 'none',
            borderRight: 'none',
            cursor: 'pointer'
          }}
        >
          Schedules & Scrape
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'logs'}
          onClick={() => setActiveTab('logs')}
          style={{
            padding: '8px 10px',
            fontSize: 11,
            fontWeight: activeTab === 'logs' ? 650 : 500,
            color: activeTab === 'logs' ? '#58a6ff' : '#8b949e',
            borderBottom: activeTab === 'logs' ? '2px solid #58a6ff' : '2px solid transparent',
            background: 'transparent',
            borderTop: 'none',
            borderLeft: 'none',
            borderRight: 'none',
            cursor: 'pointer'
          }}
        >
          Audit Logs
        </button>
      </div>

      {/* Feedback & Error Banner */}
      {syncFeedback && (
        <div style={{ padding: '6px 12px', background: 'rgba(46, 160, 67, 0.2)', borderBottom: '1px solid #2ea043', color: '#56d364', fontSize: 11 }}>
          ✓ {syncFeedback}
        </div>
      )}
      {channelsError && (
        <div style={{ padding: '6px 12px', background: 'rgba(248, 81, 73, 0.2)', borderBottom: '1px solid #f85149', color: '#ff7b72', fontSize: 11 }}>
          ✕ {channelsError}
        </div>
      )}

      {/* Main Body Content */}
      <div style={{ flex: '1 1 0%', minHeight: 0, overflowY: 'auto', padding: '12px' }}>
        {activeTab === 'channels' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
            {/* Search and Discovery row */}
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input
                type="text"
                value={channelSearch}
                onChange={(e) => setChannelSearch(e.target.value)}
                placeholder="Filter channels or DMs..."
                style={{
                  flex: 1,
                  background: '#0d1117',
                  border: '1px solid #30363d',
                  borderRadius: 6,
                  padding: '5px 8px',
                  color: '#e6edf3',
                  fontSize: 11
                }}
              />
              <button
                type="button"
                onClick={() => void handleRefreshChannels()}
                disabled={channelsLoading}
                style={{
                  background: '#21262d',
                  border: '1px solid #30363d',
                  borderRadius: 6,
                  color: '#c9d1d9',
                  padding: '5px 8px',
                  fontSize: 11,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
                title="Scan workspace for new channels"
              >
                {channelsLoading ? 'Scanning...' : 'Scan'}
              </button>
            </div>

            {/* Quick bulk action toggles */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, color: '#8b949e', padding: '2px 4px' }}>
              <span>Bulk toggle:</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => toggleAllVisible('dash', selectedDashboard.size < filteredChannels.length)}
                  style={{ background: 'transparent', border: 'none', color: '#58a6ff', cursor: 'pointer', fontSize: 10 }}
                >
                  Dash
                </button>
                <button
                  type="button"
                  onClick={() => toggleAllVisible('read', selectedAgentRead.size < filteredChannels.length)}
                  style={{ background: 'transparent', border: 'none', color: '#58a6ff', cursor: 'pointer', fontSize: 10 }}
                >
                  Read
                </button>
                <button
                  type="button"
                  onClick={() => toggleAllVisible('write', selectedAgentWrite.size < filteredChannels.length)}
                  style={{ background: 'transparent', border: 'none', color: '#58a6ff', cursor: 'pointer', fontSize: 10 }}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => toggleAllVisible('reply', selectedAutoReply.size < filteredChannels.length)}
                  style={{ background: 'transparent', border: 'none', color: '#58a6ff', cursor: 'pointer', fontSize: 10 }}
                >
                  Auto
                </button>
              </div>
            </div>

            {/* Scrollable list of channels with stacked permissions */}
            <div
              style={{
                flex: '1 1 0%',
                minHeight: 0,
                overflowY: 'auto',
                border: '1px solid #282e39',
                borderRadius: 6,
                background: '#0d1117'
              }}
            >
              {filteredChannels.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: '#8b949e', fontSize: 11 }}>
                  {channelSearch ? 'No channels matching filter' : 'No channels discovered yet. Click Scan above.'}
                </div>
              ) : (
                filteredChannels.map((c) => {
                  const badge = kindBadge(c)
                  const isDash = selectedDashboard.has(c.id)
                  const isRead = selectedAgentRead.has(c.id)
                  const isWrite = selectedAgentWrite.has(c.id)
                  const isReply = selectedAutoReply.has(c.id)

                  return (
                    <div
                      key={c.id}
                      style={{
                        padding: '8px 10px',
                        borderBottom: '1px solid #21262d',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                          <span
                            style={{
                              fontSize: 9,
                              fontWeight: 600,
                              color: badge.color,
                              background: 'rgba(255,255,255,0.06)',
                              padding: '1px 5px',
                              borderRadius: 4
                            }}
                          >
                            {badge.label}
                          </span>
                          <span style={{ fontWeight: 600, color: '#f0f6fc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.name}>
                            {c.name.startsWith('#') ? c.name : `#${c.name}`}
                          </span>
                        </div>
                      </div>

                      {/* 4-tier Stacked Checkboxes */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, fontSize: 10, color: '#c9d1d9' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 3, cursor: 'pointer' }} title="Show in cosmic dashboard">
                          <input
                            type="checkbox"
                            checked={isDash}
                            onChange={(e) => {
                              const checked = e.target.checked
                              setSelectedDashboard((prev) => {
                                const next = new Set(prev)
                                if (checked) next.add(c.id)
                                else next.delete(c.id)
                                return next
                              })
                            }}
                          />
                          <span>👁️ Dash</span>
                        </label>

                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 3, cursor: 'pointer' }} title="Allow AI agent to read messages">
                          <input
                            type="checkbox"
                            checked={isRead}
                            onChange={(e) => {
                              const checked = e.target.checked
                              setSelectedAgentRead((prev) => {
                                const next = new Set(prev)
                                if (checked) next.add(c.id)
                                else next.delete(c.id)
                                return next
                              })
                            }}
                          />
                          <span>📖 Read</span>
                        </label>

                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 3, cursor: 'pointer' }} title="Allow AI agent to write messages">
                          <input
                            type="checkbox"
                            checked={isWrite}
                            onChange={(e) => {
                              const checked = e.target.checked
                              setSelectedAgentWrite((prev) => {
                                const next = new Set(prev)
                                if (checked) next.add(c.id)
                                else next.delete(c.id)
                                return next
                              })
                            }}
                          />
                          <span>✏️ Write</span>
                        </label>

                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 3, cursor: 'pointer' }} title="Auto-reply to mentions in this channel">
                          <input
                            type="checkbox"
                            checked={isReply}
                            onChange={(e) => {
                              const checked = e.target.checked
                              setSelectedAutoReply((prev) => {
                                const next = new Set(prev)
                                if (checked) next.add(c.id)
                                else next.delete(c.id)
                                return next
                              })
                            }}
                          />
                          <span>🤖 Auto</span>
                        </label>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Save Permissions button */}
            <button
              type="button"
              onClick={() => void handleSaveChannels()}
              disabled={savingChannels || channelsLoading}
              style={{
                width: '100%',
                padding: '7px 12px',
                background: '#238636',
                border: '1px solid rgba(240, 246, 252, 0.1)',
                borderRadius: 6,
                color: '#fff',
                fontSize: 11,
                fontWeight: 650,
                cursor: 'pointer',
                transition: 'background 0.15s'
              }}
            >
              {savingChannels ? 'Saving Permissions...' : `Save Permissions (${selectedDashboard.size} Dash · ${selectedAgentRead.size} Read · ${selectedAgentWrite.size} Write)`}
            </button>
          </div>
        )}

        {activeTab === 'schedules' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Background Scraping Schedule */}
            <div style={{ background: '#0d1117', border: '1px solid #282e39', borderRadius: 8, padding: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontWeight: 650, color: '#f0f6fc' }}>Automated Scraper</span>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={scheduleEnabled}
                    onChange={(e) => void handleSaveSchedule(e.target.checked, intervalMinutes, scrapeEngine)}
                    disabled={savingSchedule}
                  />
                  <span style={{ fontSize: 11, color: scheduleEnabled ? '#3fb950' : '#8b949e' }}>
                    {scheduleEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11 }}>
                <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#8b949e' }}>Polling Interval:</span>
                  <select
                    value={intervalMinutes}
                    onChange={(e) => void handleSaveSchedule(scheduleEnabled, Number(e.target.value), scrapeEngine)}
                    disabled={savingSchedule || !scheduleEnabled}
                    style={{ background: '#161922', border: '1px solid #30363d', color: '#e6edf3', borderRadius: 4, padding: '3px 6px', fontSize: 11 }}
                  >
                    <option value={1}>Every 1 minute</option>
                    <option value={5}>Every 5 minutes</option>
                    <option value={15}>Every 15 minutes</option>
                    <option value={30}>Every 30 minutes</option>
                    <option value={60}>Every 1 hour</option>
                    <option value={360}>Every 6 hours</option>
                  </select>
                </label>

                <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#8b949e' }}>Scrape Engine:</span>
                  <select
                    value={scrapeEngine}
                    onChange={(e) => void handleSaveSchedule(scheduleEnabled, intervalMinutes, e.target.value as any)}
                    disabled={savingSchedule}
                    style={{ background: '#161922', border: '1px solid #30363d', color: '#e6edf3', borderRadius: 4, padding: '3px 6px', fontSize: 11 }}
                  >
                    <option value="direct_api">Direct API (Token)</option>
                    <option value="browser">Browser Webview (Session)</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Sync Now button */}
            <button
              type="button"
              onClick={() => void handleTriggerSync()}
              disabled={isSyncing}
              style={{
                width: '100%',
                padding: '8px 14px',
                background: '#1f6feb',
                border: '1px solid #388bfd',
                borderRadius: 6,
                color: '#fff',
                fontSize: 12,
                fontWeight: 650,
                cursor: 'pointer'
              }}
            >
              {isSyncing ? 'Syncing Now...' : '⚡ Trigger Immediate Scrape'}
            </button>
          </div>
        )}

        {activeTab === 'logs' && (
          <div style={{ height: '100%' }}>
            <ScrapeLogExplorer projectId={project.id} sourceId={source.id} />
          </div>
        )}
      </div>

      {/* Persistent Sticky Footer: Re-authenticate Workspace Button at the very bottom */}
      <div
        style={{
          borderTop: '1px solid #282e39',
          padding: '12px 14px',
          background: '#141720',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          flexShrink: 0
        }}
      >
        <button
          type="button"
          onClick={onReauthenticate}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            background: 'rgba(235, 87, 87, 0.12)',
            border: '1px solid rgba(235, 87, 87, 0.35)',
            color: '#ff6b6b',
            borderRadius: 6,
            padding: '7px 12px',
            fontSize: 11,
            fontWeight: 650,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          title="Re-open login flow to refresh cookies or multi-factor authentication"
        >
          <span>🔄</span>
          <span>Re-authenticate Workspace</span>
        </button>
        <span style={{ fontSize: 10, color: '#6e7681', textAlign: 'center' }}>
          Refresh session tokens, SSO login, or cookies
        </span>
      </div>
    </aside>
  )
}

export default PlatformControlSidebar
