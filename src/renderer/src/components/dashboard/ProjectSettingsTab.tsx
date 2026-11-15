import type React from 'react'
import { useEffect, useState } from 'react'
import type {
  DashboardChatTokenStatus,
  DashboardProject,
  DashboardRuleSetting,
  PersonRole,
  ProjectDashboardRules,
  ProjectSource
} from '../../../../shared/dashboard-contract'
import type { AppSettings } from '../../../../shared/ipc-contract'
import type { BaseAppLayoutKey } from '../../../../shared/base-app-presets'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useProjectActivity } from '../../hooks/useProjectActivity'
import { useProfileStore } from '../../hooks/useProfiles'
import { useSidebarLayout } from './use-sidebar-layout'
import { LayoutMode, DEFAULT_LAYOUT } from './sidebar-layout'

import { RunLogsModal } from './RunLogsModal'
import { CardAddModal } from './CardAddModal'
import { SourceChannelPicker } from './SourceChannelPicker'
import { WorkspaceControlModal } from './WorkspaceControlModal'
import { TeamsControlModal } from './TeamsControlModal'
import { WhatsAppControlModal } from './WhatsAppControlModal'

import type { SettingsTabKey } from './settings/settings-types'
import { GeneralTab } from './settings/GeneralTab'
import { AiTab } from './settings/AiTab'
import { DocumentsTab } from './settings/DocumentsTab'
import { SourcesTab } from './settings/SourcesTab'
import { ChannelsTab } from './settings/ChannelsTab'
import { ScheduleTab } from './settings/ScheduleTab'
import { DashboardTab } from './settings/DashboardTab'
import { SidebarLayoutTab } from './settings/SidebarLayoutTab'
import { DangerTab } from './settings/DangerTab'

export type { SettingsTabKey }

interface ProjectSettingsTabProps {
  project: DashboardProject
  onDelete?: (projectId: string) => void
}

export default function ProjectSettingsTab({
  project,
  onDelete
}: ProjectSettingsTabProps): React.ReactElement {
  const [activeTab, setActiveTab] = useState<SettingsTabKey>('ai')
  const [navCollapsed, setNavCollapsed] = useState(false)
  const [editWorkspace, setEditWorkspace] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Sources management state
  const profiles = useProfileStore((s) => s.profiles)
  const [sourceNotice, setSourceNotice] = useState<string | null>(null)
  const [scrapingSourceId, setScrapingSourceId] = useState<string | null>(null)
  const [logsOpen, setLogsOpen] = useState(false)
  const [cardAddModalOpen, setCardAddModalOpen] = useState(false)
  const [cardAddModalTab, setCardAddModalTab] = useState<'global' | 'my' | 'client'>('my')
  const [pickerSourceId, setPickerSourceId] = useState<string | null>(null)
  const [controlSourceId, setControlSourceId] = useState<string | null>(null)

  // Schedule state
  const [startDate, setStartDate] = useState(project.startDate ?? '')
  const [endDate, setEndDate] = useState(project.endDate ?? '')
  const [completion, setCompletion] = useState(
    project.manualCompletion != null ? String(project.manualCompletion) : ''
  )
  const [scheduleSaving, setScheduleSaving] = useState(false)
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null)
  const [scheduleError, setScheduleError] = useState<string | null>(null)

  // Activity & advance participant roles
  const activityState = useProjectActivity(project.id)
  const [manualPersonName, setManualPersonName] = useState('')
  const [manualPersonRole, setManualPersonRole] = useState<PersonRole>('client')

  // Global settings for dashboard rule inheritance resolution
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null)

  useEffect(() => {
    if (window.api?.app?.getSettings) {
      window.api.app.getSettings().then(setAppSettings).catch(console.error)
    }
  }, [])

  const handleUpdateDashboardRule = async (
    category: 'platforms' | 'cards',
    key: string,
    value: DashboardRuleSetting
  ): Promise<void> => {
    const currentRules = project.dashboardRules ?? {}
    const nextCategory = { ...(currentRules[category] ?? {}), [key]: value }
    const nextRules: ProjectDashboardRules = {
      ...currentRules,
      [category]: nextCategory
    }
    await useDashboardStore.getState().upsertProject({
      ...project,
      dashboardRules: nextRules
    })
  }

  const handleResetDashboardRules = async (): Promise<void> => {
    await useDashboardStore.getState().upsertProject({
      ...project,
      dashboardRules: undefined
    })
  }

  const handleToggleAdvanceControl = async (): Promise<void> => {
    const nextVal = !project.advanceDashboardControl
    await useDashboardStore.getState().upsertProject({
      ...project,
      advanceDashboardControl: nextVal
    })
  }

  const handleUpdatePersonRole = async (personName: string, role: PersonRole): Promise<void> => {
    const key = personName.trim().toLowerCase()
    const nextRoles = { ...(project.personRoles || {}), [key]: role }
    await useDashboardStore.getState().upsertProject({
      ...project,
      personRoles: nextRoles
    })
  }

  const handleRemovePersonRole = async (personName: string): Promise<void> => {
    const key = personName.trim().toLowerCase()
    const nextRoles = { ...(project.personRoles || {}) }
    delete nextRoles[key]
    await useDashboardStore.getState().upsertProject({
      ...project,
      personRoles: nextRoles
    })
  }

  // Layout state
  const { layout, updateLayout } = useSidebarLayout(project.id)

  // Token status
  const [tokenStatus, setTokenStatus] = useState<DashboardChatTokenStatus | null>(null)
  const [baseAppLayout, setBaseAppLayout] = useState<BaseAppLayoutKey>('standard')

  useEffect(() => {
    void window.api?.app?.getSettings?.().then((s: any) => {
      if (s?.baseAppLayout) setBaseAppLayout(s.baseAppLayout)
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    void window.api.dashboard
      .getChatTokenStatus(project.id)
      .then((status) => {
        if (!cancelled) setTokenStatus(status)
      })
      .catch(() => {
        if (!cancelled) setTokenStatus(null)
      })
    return () => {
      cancelled = true
    }
  }, [project.id])

  useEffect(() => {
    if (pickerSourceId || controlSourceId) {
      void window.api?.profiles?.setEmbedVisible?.(false)
    } else {
      void window.api?.profiles?.setEmbedVisible?.(true)
    }
  }, [pickerSourceId, controlSourceId])

  const closeChannelPicker = (): void => {
    setPickerSourceId(null)
  }

  const handleModeChange = (mode: LayoutMode): void => {
    updateLayout({ ...layout, mode })
  }

  const handleToggleSection = (sectionKey: string): void => {
    const hidden = new Set(layout.custom.hiddenSections)
    if (hidden.has(sectionKey)) {
      hidden.delete(sectionKey)
    } else {
      hidden.add(sectionKey)
    }
    updateLayout({
      ...layout,
      custom: { ...layout.custom, hiddenSections: Array.from(hidden) }
    })
  }

  const handleResetLayout = (): void => {
    updateLayout(DEFAULT_LAYOUT)
  }

  const handleToggleActiveGlobalItem = (itemId: string, allItemIds: string[]): void => {
    const current = layout.custom.activeGlobalItems !== undefined
      ? [...layout.custom.activeGlobalItems]
      : [...allItemIds]

    let updatedActive: string[]
    if (current.includes(itemId)) {
      updatedActive = current.filter((id) => id !== itemId)
    } else {
      updatedActive = [...current, itemId]
    }

    const currentAllowed = layout.custom.allowedGlobalLinks !== undefined
      ? [...layout.custom.allowedGlobalLinks]
      : [...allItemIds]
    const updatedAllowed = current.includes(itemId)
      ? currentAllowed.filter((id) => id !== itemId)
      : (currentAllowed.includes(itemId) ? currentAllowed : [...currentAllowed, itemId])

    updateLayout({
      ...layout,
      custom: {
        ...layout.custom,
        activeGlobalItems: updatedActive,
        allowedGlobalLinks: updatedAllowed
      }
    })
  }

  const handleToggleAllowedGlobalLink = (linkId: string, allGlobalItemIds: string[]): void => {
    const current = layout.custom.allowedGlobalLinks !== undefined
      ? [...layout.custom.allowedGlobalLinks]
      : [...allGlobalItemIds]

    let updated: string[]
    if (current.includes(linkId)) {
      updated = current.filter((id) => id !== linkId)
    } else {
      updated = [...current, linkId]
    }

    updateLayout({
      ...layout,
      custom: {
        ...layout.custom,
        allowedGlobalLinks: updated
      }
    })
  }

  const handleToggleHideAddButton = (): void => {
    const isCurrentlyHidden = layout.custom.hideAddButton ?? true
    updateLayout({
      ...layout,
      custom: {
        ...layout.custom,
        hideAddButton: !isCurrentlyHidden
      }
    })
  }

  const handleToggleSubItem = (parentKey: string, subItemKey: string): void => {
    const currentHidden = new Set(layout.custom.hiddenItems?.[parentKey] ?? [])
    if (currentHidden.has(subItemKey)) {
      currentHidden.delete(subItemKey)
    } else {
      currentHidden.add(subItemKey)
    }
    updateLayout({
      ...layout,
      custom: {
        ...layout.custom,
        hiddenItems: {
          ...layout.custom.hiddenItems,
          [parentKey]: Array.from(currentHidden)
        }
      }
    })
  }

  const saveSchedule = async (): Promise<void> => {
    setScheduleSaving(true)
    setScheduleNotice(null)
    setScheduleError(null)
    try {
      const parsed = completion === '' ? undefined : Number(completion)
      await useDashboardStore.getState().upsertProject({
        ...project,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        manualCompletion:
          parsed === undefined || !Number.isFinite(parsed)
            ? undefined
            : Math.max(0, Math.min(100, Math.round(parsed)))
      })
      setScheduleNotice('Schedule saved')
    } catch (err) {
      setScheduleError(err instanceof Error ? err.message : 'Could not save the schedule')
    } finally {
      setScheduleSaving(false)
    }
  }

  const handleDeleteProject = async (): Promise<void> => {
    if (onDelete) {
      onDelete(project.id)
    } else {
      await useDashboardStore.getState().deleteProject(project.id)
    }
  }

  const isScheduleChanged =
    startDate !== (project.startDate ?? '') ||
    endDate !== (project.endDate ?? '') ||
    completion !== (project.manualCompletion != null ? String(project.manualCompletion) : '')

  const navItems: Array<{ key: SettingsTabKey; label: string; icon: string; danger?: boolean }> = [
    { key: 'general', label: 'General', icon: 'ℹ' },
    { key: 'ai', label: 'AI Configuration', icon: '✨' },
    { key: 'documents', label: 'Documents & Specs', icon: '📄' },
    { key: 'sources', label: 'Sources', icon: '🔌' },
    { key: 'channels', label: 'Channels', icon: '#' },
    { key: 'schedule', label: 'Schedule', icon: '📅' },
    { key: 'dashboard', label: 'Dashboard', icon: '📊' },
    { key: 'sidebar', label: 'Sidebar layout', icon: '◫' },
    { key: 'danger', label: 'Danger zone', icon: '⚠', danger: true }
  ]

  const handleToggleSourceEnabled = async (sourceId: string, currentEnabled: boolean): Promise<void> => {
    await useDashboardStore.getState().updateSource({
      projectId: project.id,
      sourceId,
      patch: { enabled: !currentEnabled }
    })
    setSourceNotice(`Source ${currentEnabled ? 'paused' : 'resumed'}`)
    setTimeout(() => setSourceNotice(null), 3000)
  }

  const handleToggleChannelPermission = async (
    sourceId: string,
    channelId: string,
    tier: 'dash' | 'read' | 'write' | 'auto_reply',
    currentValue: boolean
  ): Promise<void> => {
    const source = (project.sources ?? []).find((item) => item.id === sourceId)
    if (!source) return
    const nextValue = !currentValue
    await useDashboardStore.getState().updateSource({
      projectId: project.id,
      sourceId,
      patch: {
        channels: source.channels.map((channel) => {
          if (channel.id !== channelId) return channel
          if (tier === 'dash') return { ...channel, enabled: nextValue }
          if (tier === 'read') return { ...channel, agentRead: nextValue }
          if (tier === 'write') return { ...channel, agentWrite: nextValue }
          if (tier === 'auto_reply') return { ...channel, autoReply: nextValue }
          return channel
        }),
        channelsReviewedAt: source.channelsReviewedAt ?? new Date().toISOString()
      }
    })
    const label =
      tier === 'dash'
        ? 'Dashboard Scrape'
        : tier === 'read'
          ? 'Agent Read'
          : tier === 'write'
            ? 'Agent Write'
            : 'Auto-Reply'
    setSourceNotice(`${label} ${nextValue ? 'enabled' : 'disabled'} for channel`)
    setTimeout(() => setSourceNotice(null), 3000)
  }

  const handleUpdateSourceSettings = async (
    sourceId: string,
    patch: Partial<ProjectSource>
  ): Promise<void> => {
    await useDashboardStore.getState().updateSource({
      projectId: project.id,
      sourceId,
      patch
    })
    setSourceNotice('Scrape settings saved')
    setTimeout(() => setSourceNotice(null), 2500)
  }

  const handleAddWorkspaceSourceDirect = async (
    targetProfileId: string,
    teamId: string,
    teamName: string,
    role: 'client' | 'ours'
  ): Promise<string> => {
    const existing = (project.sources ?? []).find(
      (s) => s.workspaceId === teamId && (s.profileId === targetProfileId || !s.profileId)
    )
    if (existing) {
      if (existing.enabled === false) {
        await handleToggleSourceEnabled(existing.id, false)
      }
      if (!existing.channelsReviewedAt) setPickerSourceId(existing.id)
      return existing.id
    }

    const newSourceId = `src-browser-${Date.now().toString(36)}`
    const now = new Date().toISOString()
    const newSource: ProjectSource = {
      id: newSourceId,
      kind: 'browser',
      platform: 'slack',
      profileId: targetProfileId,
      workspaceId: teamId,
      workspaceName: teamName,
      channels: [],
      role,
      backfillDays: 7,
      enabled: true,
      status: 'connected',
      selectionMode: 'include',
      createdAt: now,
      updatedAt: now
    }
    const currentSources = project.sources ?? []
    await useDashboardStore.getState().upsertProject({
      ...project,
      sources: [...currentSources, newSource]
    })
    setPickerSourceId(newSourceId)
    setSourceNotice(`Added ${teamName}. Choose the channels to scrape.`)
    setTimeout(() => setSourceNotice(null), 4000)
    return newSourceId
  }

  const handleScrapeWorkspaceDirect = async (
    targetProfileId: string,
    teamId: string,
    teamName: string,
    role: 'client' | 'ours'
  ): Promise<void> => {
    const sourceId = await handleAddWorkspaceSourceDirect(targetProfileId, teamId, teamName, role)
    const source = (useDashboardStore.getState().snapshot?.projects ?? [])
      .find((item) => item.project.id === project.id)
      ?.project.sources?.find((item) => item.id === sourceId)
    if (!source?.channelsReviewedAt) {
      setPickerSourceId(sourceId)
      setSourceNotice('Choose at least one channel before the first scrape.')
      return
    }
    await handleScrapeSource(sourceId)
  }

  const handleScrapeSource = async (sourceId: string): Promise<void> => {
    const source = (project.sources ?? []).find((item) => item.id === sourceId)
    if (!source?.channelsReviewedAt) {
      setPickerSourceId(sourceId)
      setSourceNotice('Review and select channels before scraping this workspace.')
      return
    }
    if (
      (source.selectionMode ?? 'include') === 'include' &&
      !source.channels.some((channel) => channel.enabled !== false)
    ) {
      setPickerSourceId(sourceId)
      setSourceNotice('No channels selected. Choose at least one channel first.')
      return
    }
    setScrapingSourceId(sourceId)
    setSourceNotice('Scraping workspace messages via browser...')
    try {
      const res = await useDashboardStore.getState().syncSource({
        projectId: project.id,
        sourceId
      })
      if (res.status === 'success') {
        setSourceNotice(`Scraped successfully: ${res.newMessages} new messages found across ${res.channelsRead} channels.`)
      } else {
        setSourceNotice(res.error ? `Scrape failed: ${res.error}` : 'Scrape completed with issues.')
      }
    } catch (err) {
      setSourceNotice(err instanceof Error ? `Scrape error: ${err.message}` : 'Scrape failed')
    } finally {
      setScrapingSourceId(null)
      setTimeout(() => setSourceNotice(null), 5000)
    }
  }

  const handleRemoveSource = async (sourceId: string): Promise<void> => {
    const updatedSources = (project.sources ?? []).filter((s) => s.id !== sourceId)
    await useDashboardStore.getState().upsertProject({
      ...project,
      sources: updatedSources
    })
    setSourceNotice('Source removed')
    setTimeout(() => setSourceNotice(null), 3000)
  }

  return (
    <div className="ws-settings" data-testid="project-settings-tab">
      <div className="ws-settings-shell">
        {/* Sticky Header */}
        <header className="ws-settings-header" data-testid="settings-header">
          <div className="ws-settings-title-row">
            <div className="ws-settings-title-group">
              <h2 className="ws-settings-title">
                <span className="proj-name">{project.name}</span>
                <span className="proj-sep">/</span>
                <span className="proj-sub">Settings</span>
              </h2>
            </div>
          </div>
        </header>

        {/* Vertical Layout with Collapsible Nav Sidebar */}
        <div className="ws-settings-layout">
          <aside className={`ws-settings-nav-sidebar${navCollapsed ? ' is-collapsed' : ''}`} aria-label="Settings navigation">
            <div className="ws-settings-nav-toggle">
              <button
                type="button"
                className="ws-settings-nav-toggle-btn"
                onClick={() => setNavCollapsed((v) => !v)}
                title={navCollapsed ? 'Expand navigation' : 'Collapse navigation'}
              >
                {navCollapsed ? '»' : '«'}
              </button>
            </div>
            <ul className="ws-settings-nav-list" role="tablist">
              {navItems.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === item.key}
                    className={`ws-settings-nav-item${activeTab === item.key ? ' is-active' : ''}${item.danger ? ' is-danger' : ''}`}
                    onClick={() => setActiveTab(item.key)}
                    data-testid={`tab-${item.key}`}
                    title={navCollapsed ? item.label : undefined}
                  >
                    <span className="ws-settings-nav-icon">{item.icon}</span>
                    {!navCollapsed && <span className="ws-settings-nav-label">{item.label}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <div className="ws-settings-main-pane">
            <div className="ws-settings-content" data-testid="settings-content">
              {activeTab === 'general' && (
                <GeneralTab
                  project={project}
                  activityState={activityState}
                  manualPersonName={manualPersonName}
                  setManualPersonName={setManualPersonName}
                  manualPersonRole={manualPersonRole}
                  setManualPersonRole={setManualPersonRole}
                  handleToggleAdvanceControl={handleToggleAdvanceControl}
                  handleUpdatePersonRole={handleUpdatePersonRole}
                  handleRemovePersonRole={handleRemovePersonRole}
                />
              )}

              {activeTab === 'ai' && <AiTab project={project} />}

              {activeTab === 'documents' && (
                <DocumentsTab
                  project={project}
                  sourceNotice={sourceNotice}
                  setSourceNotice={setSourceNotice}
                />
              )}

              {activeTab === 'sources' && (
                <SourcesTab
                  project={project}
                  profiles={profiles}
                  sourceNotice={sourceNotice}
                  setSourceNotice={setSourceNotice}
                  scrapingSourceId={scrapingSourceId}
                  setLogsOpen={setLogsOpen}
                  setCardAddModalOpen={setCardAddModalOpen}
                  setCardAddModalTab={setCardAddModalTab}
                  setPickerSourceId={setPickerSourceId}
                  setControlSourceId={setControlSourceId}
                  handleToggleSourceEnabled={handleToggleSourceEnabled}
                  handleScrapeSource={handleScrapeSource}
                  handleRemoveSource={handleRemoveSource}
                  handleUpdateSourceSettings={handleUpdateSourceSettings}
                  handleScrapeWorkspaceDirect={handleScrapeWorkspaceDirect}
                  handleAddWorkspaceSourceDirect={handleAddWorkspaceSourceDirect}
                  handleToggleChannelPermission={handleToggleChannelPermission}
                />
              )}

              {activeTab === 'channels' && (
                <ChannelsTab
                  project={project}
                  editWorkspace={editWorkspace}
                  setEditWorkspace={setEditWorkspace}
                  tokenStatus={tokenStatus}
                />
              )}

              {activeTab === 'schedule' && (
                <ScheduleTab
                  startDate={startDate}
                  setStartDate={setStartDate}
                  endDate={endDate}
                  setEndDate={setEndDate}
                  completion={completion}
                  setCompletion={setCompletion}
                  setScheduleNotice={setScheduleNotice}
                  scheduleError={scheduleError}
                  scheduleNotice={scheduleNotice}
                  scheduleSaving={scheduleSaving}
                  isScheduleChanged={isScheduleChanged}
                  saveSchedule={saveSchedule}
                />
              )}

              {activeTab === 'dashboard' && (
                <DashboardTab
                  project={project}
                  appSettings={appSettings}
                  handleResetDashboardRules={handleResetDashboardRules}
                  handleUpdateDashboardRule={handleUpdateDashboardRule}
                />
              )}

              {activeTab === 'sidebar' && (
                <SidebarLayoutTab
                  project={project}
                  layout={layout}
                  updateLayout={updateLayout}
                  profiles={profiles}
                  baseAppLayout={baseAppLayout}
                  handleModeChange={handleModeChange}
                  handleToggleSection={handleToggleSection}
                  handleResetLayout={handleResetLayout}
                  handleToggleHideAddButton={handleToggleHideAddButton}
                  handleToggleActiveGlobalItem={handleToggleActiveGlobalItem}
                  handleToggleAllowedGlobalLink={handleToggleAllowedGlobalLink}
                  handleToggleSubItem={handleToggleSubItem}
                  handleRemoveSource={handleRemoveSource}
                  setPickerSourceId={setPickerSourceId}
                  setControlSourceId={setControlSourceId}
                  setCardAddModalTab={setCardAddModalTab}
                  setCardAddModalOpen={setCardAddModalOpen}
                  handleToggleSourceEnabled={handleToggleSourceEnabled}
                />
              )}

              {activeTab === 'danger' && (
                <DangerTab
                  project={project}
                  confirmDelete={confirmDelete}
                  setConfirmDelete={setConfirmDelete}
                  handleDeleteProject={handleDeleteProject}
                />
              )}
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <footer className="ws-settings-footer" data-testid="settings-footer">
          <div className="ws-settings-footer-left">
            {isScheduleChanged && activeTab === 'schedule' ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--warn)' }}>
                <span className="ws-settings-unsaved-dot" />
                <span>Unsaved changes</span>
              </span>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>
                Settings are saved per section.
              </span>
            )}
          </div>
          <div className="ws-settings-footer-right">
            {activeTab === 'schedule' ? (
              <button
                type="button"
                className="dash-primary"
                disabled={scheduleSaving || !isScheduleChanged}
                onClick={() => void saveSchedule()}
              >
                {scheduleSaving ? 'Saving…' : 'Save schedule'}
              </button>
            ) : null}
          </div>
        </footer>
      </div>

      <RunLogsModal
        open={logsOpen}
        projectId={project.id}
        projectName={project.name}
        onClose={() => setLogsOpen(false)}
      />

      <CardAddModal
        open={cardAddModalOpen}
        project={project}
        defaultTab={cardAddModalTab}
        onClose={() => setCardAddModalOpen(false)}
        onSuccess={() => setCardAddModalOpen(false)}
      />

      {pickerSourceId
        ? (() => {
            const pickerSource = (project.sources ?? []).find((source) => source.id === pickerSourceId)
            if (!pickerSource) return null
            return (
              <SourceChannelPicker
                projectId={project.id}
                source={pickerSource}
                open
                onClose={closeChannelPicker}
                onSaved={() => {
                  setSourceNotice('Channel selection saved')
                  setTimeout(() => setSourceNotice(null), 3000)
                }}
              />
            )
          })()
        : null}

      {controlSourceId
        ? (() => {
            const ctrlSource = (project.sources ?? []).find((s) => s.id === controlSourceId)
            if (!ctrlSource) return null
            if (ctrlSource.platform === 'teams') {
              return (
                <TeamsControlModal
                  open
                  project={project}
                  source={ctrlSource}
                  onClose={() => setControlSourceId(null)}
                />
              )
            }
            if (ctrlSource.platform === 'whatsapp') {
              return (
                <WhatsAppControlModal
                  open
                  project={project}
                  source={ctrlSource}
                  onClose={() => setControlSourceId(null)}
                />
              )
            }
            return (
              <WorkspaceControlModal
                open
                project={project}
                source={ctrlSource}
                onClose={() => setControlSourceId(null)}
              />
            )
          })()
        : null}
    </div>
  )
}
