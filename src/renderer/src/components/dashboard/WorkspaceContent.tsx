import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import type { CardView, CardSummary } from './card-view'
import type {
  DashboardProject,
  DashboardProjectSnapshot,
  ProjectSource
} from '../../../../shared/dashboard-contract'
import CentreContent from './CentreContent'
import CentreVisuals from './CentreVisuals'
import DashboardPage from './DashboardPage'
import NavIcon from './nav-icons'
import { DetailBody, GuideDetailBody } from './guide-content'
import SlackChatTab from './SlackChatTab'
import CardLiveSlackEmbed from './CardLiveSlackEmbed'
import CardLiveWebEmbed from './CardLiveWebEmbed'
import ProjectSettingsTab from './ProjectSettingsTab'
import AgentChatPanel from './AgentChatPanel'
import { requestMessageJump } from './jump-to-message'
import SchedulesPage from './SchedulesPage'
import { SourceChannelPicker } from './SourceChannelPicker'
import { PlatformControlModal } from '../../platforms/components/PlatformControlModal'
import { useProfileStore } from '../../hooks/useProfiles'
import { useDashboardStore, type SplitViewMode } from '../../hooks/useDashboard'
import { BASE_APP_PRESETS } from '../../../../shared/base-app-presets'
import {
  channelIdOf,
  connectorOf,
  connectorOfSelection,
  detailKeyOf,
  guideSectionOf,
  isChannelId,
  isDetailId,
  isGlobalWorkspaceId,
  isGuideId,
  isVisualId,
  isSocialChatId,
  socialSourceIdOf,
  navRowOf,
  slackSourceOf,
  visualKeyOf,
  xomniModeOf,
  type ConnectorChannelLists,
  type OpenGroup,
  type SelectionId,
  type WorkspaceNavState
} from './workspace-nav'

interface WorkspaceContentProps {
  view: CardView
  summary: CardSummary
  project: DashboardProject
  snapshot: DashboardProjectSnapshot
  nav: WorkspaceNavState
  channels: ConnectorChannelLists
  syncing: boolean
  onSync: () => void
  onOpenSettings: () => void
  onSelect: (selection: SelectionId) => void
  /** Dashboard overview → chat hand-off. */
  chatDraft?: string | null
  onConsumeChatDraft?: () => void
}

/** Headings for the bodies no row owns. */
const GROUP_META: Record<OpenGroup, { title: string; desc: string }> = {
  dash: { title: 'Dashboard', desc: 'Everything about this project at a glance.' },
  xomni: { title: 'Xomni', desc: 'Chat with this project.' },
  slack: {
    title: 'Connect channel',
    desc: 'Messages from Our Slack and the client’s Slack workspace.'
  },
  info: { title: 'Project info', desc: 'What this card has learned about the project.' },
  viz: { title: 'Visualizations', desc: 'Charts built from this project’s own numbers.' },
  settings: { title: 'Settings', desc: 'Model, key, channels and dates for this card.' }
}

function panelMeta(
  nav: WorkspaceNavState,
  channels: ConnectorChannelLists
): { title: string; desc: string } {
  const sel = nav.selection
  if (sel && isChannelId(sel)) {
    const key = connectorOfSelection(sel)
    const connector = connectorOf(key)
    const id = channelIdOf(sel)
    const entry = channels[key ?? 'client']?.entries.find((ch) => ch.id === id)
    return {
      title: entry ? `#${entry.name}` : (connector?.label ?? 'Channels'),
      desc: 'One channel from this connector. Replies post here.'
    }
  }
  // A connector's whole-workspace row is named "All channels" in the dropdown,
  // which only reads clearly next to the connector's own label.
  if (sel && sel.startsWith('s:')) {
    const connector = connectorOf(connectorOfSelection(sel))
    if (connector) return { title: `All of ${connector.label}`, desc: connector.note }
  }
  const row = navRowOf(nav.selection)
  if (row) return { title: row.label, desc: row.desc }
  return GROUP_META[nav.openGroup]
}

interface PlatformSplitContainerProps {
  appId: 'slack' | 'teams' | 'whatsapp'
  embedNode: React.ReactNode
  splitMode: SplitViewMode
  splitRatio: number
  onSplitRatioChange: (ratio: number) => void
  project: DashboardProject
  summary: CardSummary
  identity: CardView['identity']
  chatDraft?: string | null
  onConsumeChatDraft?: () => void
  onOpenSettings: () => void
  onOpenControl?: (sourceId?: string) => void
  onSelect: (selection: SelectionId) => void
  primarySource: ProjectSource | null
  effectiveSlackTeamId?: string
  backgroundColor?: string
  targetSocialSource?: ProjectSource | null
  isSocialChat?: boolean
}

function PlatformSplitContainer({
  appId,
  embedNode,
  splitMode,
  splitRatio,
  onSplitRatioChange,
  project,
  summary,
  identity,
  chatDraft,
  onConsumeChatDraft,
  onOpenSettings,
  onOpenControl,
  onSelect,
  primarySource,
  effectiveSlackTeamId,
  backgroundColor,
  targetSocialSource,
  isSocialChat
}: PlatformSplitContainerProps): React.JSX.Element {
  const [isDragging, setIsDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const cleanupDragRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      if (cleanupDragRef.current) {
        cleanupDragRef.current()
      }
    }
  }, [])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault()
      setIsDragging(true)

      const handlePointerMove = (ev: PointerEvent) => {
        const container = containerRef.current
        if (!container) return
        const rect = container.getBoundingClientRect()
        if (rect.width <= 0) return
        const offsetX = ev.clientX - rect.left
        const percent = (offsetX / rect.width) * 100
        const clamped = Math.max(20, Math.min(80, Math.round(percent)))
        onSplitRatioChange(clamped)
      }

      const handlePointerUp = () => {
        setIsDragging(false)
        window.removeEventListener('pointermove', handlePointerMove)
        window.removeEventListener('pointerup', handlePointerUp)
        window.removeEventListener('pointercancel', handlePointerUp)
        cleanupDragRef.current = null
      }

      window.addEventListener('pointermove', handlePointerMove)
      window.addEventListener('pointerup', handlePointerUp)
      window.addEventListener('pointercancel', handlePointerUp)
      cleanupDragRef.current = handlePointerUp
    },
    [onSplitRatioChange]
  )

  const resolvedSocialSource = useMemo(() => {
    if (targetSocialSource) return targetSocialSource
    const found = (project.sources ?? []).find(
      (s) =>
        (s.platform || 'slack').toLowerCase() === appId &&
        s.enabled !== false &&
        !(s.role === 'ours' && (s.id === 'src-agentwork' || s.workspaceId === 'T_AGENTWORK'))
    )
    if (found) return found

    return {
      id: `src-synth-${appId}-${project.id}`,
      kind: 'browser' as const,
      platform: appId,
      profileId: project.profileId,
      workspaceId: appId === 'slack' ? (effectiveSlackTeamId || project.teamId || 'team') : `${appId}-main`,
      workspaceName:
        appId === 'teams'
          ? 'Microsoft Teams'
          : appId === 'whatsapp'
            ? 'WhatsApp'
            : (project.teamName || identity.teamName || 'Slack Workspace'),
      channels: [],
      role: 'ours' as const,
      enabled: true,
      status: 'connected' as const,
      backfillDays: 7 as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  }, [targetSocialSource, project.sources, project.id, project.profileId, project.teamId, project.teamName, identity.teamName, appId, effectiveSlackTeamId])

  // In social chat mode:
  //   Mode 1 ('normal'): 100% Dedicated Platform Agent (embed hidden in background)
  //   Mode 2 ('split'):  50/50 side-by-side platform embed on left + agent on right
  //   Mode 3 ('agent'):  100% Live Platform Webview
  // In non-social mode (e.g. My Accounts):
  //   Mode 1 ('normal'): 100% Live Platform Webview
  //   Mode 2 ('split'):  50/50 side-by-side webview on left + agent on right
  //   Mode 3 ('agent'):  100% Dedicated Platform Agent
  const showAgentOnly = (isSocialChat && splitMode === 'normal') || (!isSocialChat && splitMode === 'agent')
  const showEmbedOnly = (!isSocialChat && splitMode === 'normal') || (isSocialChat && splitMode === 'agent')

  if (showEmbedOnly) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          flex: '1 1 0%',
          minHeight: 0,
          background: backgroundColor ?? 'var(--bg-page)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {embedNode}
      </div>
    )
  }

  if (showAgentOnly) {
    return (
      <div
        className="cosmic-split-container is-agent-only"
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          flex: '1 1 0%',
          minHeight: 0,
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div style={{ display: 'none' }}>{embedNode}</div>
        <div
          style={{
            width: '100%',
            height: '100%',
            flex: '1 1 0%',
            minHeight: 0,
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--bg-page)'
          }}
        >
          <AgentChatPanel
            key={`agent-only:${summary.projectId}:${resolvedSocialSource?.id || appId}`}
            projectName={identity.name}
            projectId={summary.projectId}
            mode="social"
            socialSource={resolvedSocialSource}
            sources={project.sources}
            initialQuestion={chatDraft}
            onConsumeInitial={onConsumeChatDraft}
            onOpenSettings={onOpenSettings}
            onOpenControl={() => {
              if (resolvedSocialSource) onOpenControl?.(resolvedSocialSource.id)
              else if (primarySource) onOpenControl?.(primarySource.id)
            }}
            onOpenLiveEmbed={() => {
              if (isSocialChat) {
                useDashboardStore.getState().setSplitMode('agent')
                return
              }
              if (resolvedSocialSource?.platform === 'teams') {
                onSelect('c:teams:main')
              } else if (resolvedSocialSource?.platform === 'whatsapp') {
                onSelect('c:whatsapp:main')
              } else if (resolvedSocialSource?.profileId && resolvedSocialSource?.workspaceId) {
                onSelect(`w:${resolvedSocialSource.profileId}:${resolvedSocialSource.workspaceId}` as SelectionId)
              } else {
                onSelect('s:client')
              }
            }}
            onOpenSource={(ref) => {
              requestMessageJump({
                projectId: summary.projectId,
                source: ref.source,
                channelId: ref.channelId,
                ts: ref.ts
              })
              onSelect(
                `c:${ref.source === 'ours' ? 'team' : 'client'}:${ref.channelId}` as SelectionId
              )
            }}
          />
        </div>
      </div>
    )
  }

  // splitMode === 'split'
  return (
    <div
      ref={containerRef}
      className="cosmic-split-container"
      style={{
        display: 'flex',
        flexDirection: 'row',
        width: '100%',
        height: '100%',
        flex: '1 1 0%',
        minHeight: 0,
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Left Column: Platform Embed */}
      <div
        className="cosmic-split-pane-left"
        style={{
          width: `${splitRatio}%`,
          height: '100%',
          minWidth: '20%',
          maxWidth: '80%',
          position: 'relative',
          overflow: 'hidden',
          background: backgroundColor ?? 'var(--bg-page)'
        }}
      >
        {embedNode}
      </div>

      {/* Center Draggable Divider */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-valuenow={splitRatio}
        aria-valuemin={20}
        aria-valuemax={80}
        tabIndex={0}
        aria-label="Split resize divider"
        className={`cosmic-split-divider ${isDragging ? 'is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault()
            onSplitRatioChange(Math.max(20, splitRatio - 5))
          } else if (e.key === 'ArrowRight') {
            e.preventDefault()
            onSplitRatioChange(Math.min(80, splitRatio + 5))
          }
        }}
        title="Drag or use arrow keys to resize split panes"
      />

      {/* Right Column: Autonomous Social Agent */}
      <div
        className="cosmic-split-pane-right"
        style={{
          width: `${100 - splitRatio}%`,
          height: '100%',
          minWidth: '20%',
          maxWidth: '80%',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-page)'
        }}
      >
        <AgentChatPanel
          key={`split-agent:${summary.projectId}:${resolvedSocialSource?.id || appId}`}
          projectName={identity.name}
          projectId={summary.projectId}
          mode="social"
          isSplitMode={true}
          socialSource={resolvedSocialSource}
          sources={project.sources}
          initialQuestion={chatDraft}
          onConsumeInitial={onConsumeChatDraft}
          onOpenSettings={onOpenSettings}
          onOpenControl={() => {
            if (resolvedSocialSource) onOpenControl?.(resolvedSocialSource.id)
            else if (primarySource) onOpenControl?.(primarySource.id)
          }}
          onOpenLiveEmbed={() => {
            if (isSocialChat) {
              useDashboardStore.getState().setSplitMode('agent')
              return
            }
            if (resolvedSocialSource?.platform === 'teams') {
              onSelect('c:teams:main')
            } else if (resolvedSocialSource?.platform === 'whatsapp') {
              onSelect('c:whatsapp:main')
            } else if (resolvedSocialSource?.profileId && resolvedSocialSource?.workspaceId) {
              onSelect(`w:${resolvedSocialSource.profileId}:${resolvedSocialSource.workspaceId}` as SelectionId)
            } else {
              onSelect('s:client')
            }
          }}
          onOpenSource={(ref) => {
            requestMessageJump({
              projectId: summary.projectId,
              source: ref.source,
              channelId: ref.channelId,
              ts: ref.ts
            })
            onSelect(
              `c:${ref.source === 'ours' ? 'team' : 'client'}:${ref.channelId}` as SelectionId
            )
          }}
        />
      </div>

      {/* Transparent overlay during dragging to prevent WebContentsView from swallowing pointer events */}
      {isDragging && <div className="cosmic-split-drag-overlay" />}
    </div>
  )
}

export default function WorkspaceContent({
  view,
  summary,
  project,
  snapshot,
  nav,
  channels,
  syncing,
  onSync,
  onOpenSettings,
  onSelect,
  chatDraft,
  onConsumeChatDraft
}: WorkspaceContentProps): React.ReactElement {
  const { centre, leftSidebar, rightSidebar, identity } = view
  const { title, desc } = panelMeta(nav, channels)
  const sel = nav.selection

  const profiles = useProfileStore((s) => s.profiles)
  const targetProfile = profiles.find((p) => p.id === project.profileId) ?? profiles[0]

  const [authBusyApp, setAuthBusyApp] = useState<'slack' | 'teams' | 'whatsapp' | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [slackViewMode, setSlackViewMode] = useState<'messages' | 'live'>('live')
  const [cardAuthenticated, setCardAuthenticated] = useState<boolean | null>(null)
  const [_cardAuth, setCardAuth] = useState<{
    slack: boolean | null
    teams: boolean | null
    whatsapp: boolean | null
  }>({
    slack: null,
    teams: null,
    whatsapp: null
  })
  const [channelPickerSourceId, setChannelPickerSourceId] = useState<string | null>(null)
  const [controlSource, setControlSource] = useState<ProjectSource | null>(null)

  const splitMode = useDashboardStore((s) => s.splitMode)
  const splitRatio = useDashboardStore((s) => s.splitRatio)
  const setSplitRatio = useDashboardStore((s) => s.setSplitRatio)

  useEffect(() => {
    let cancelled = false
    if (!project?.id) return

    const checkAll = async () => {
      try {
        const [slackAuth, teamsAuth, whatsappAuth] = await Promise.all([
          window.api?.dashboard?.checkCardAuth?.({ projectId: project.id, appId: 'slack' }).catch(() => false),
          window.api?.dashboard?.checkCardAuth?.({ projectId: project.id, appId: 'teams' }).catch(() => false),
          window.api?.dashboard?.checkCardAuth?.({ projectId: project.id, appId: 'whatsapp' }).catch(() => false)
        ])
        if (!cancelled) {
          setCardAuth({
            slack: Boolean(slackAuth),
            teams: Boolean(teamsAuth),
            whatsapp: Boolean(whatsappAuth)
          })
          setCardAuthenticated(Boolean(slackAuth))
        }
      } catch {
        if (!cancelled) {
          setCardAuth({ slack: false, teams: false, whatsapp: false })
          setCardAuthenticated(false)
        }
      }
    }

    void checkAll()
    return () => {
      cancelled = true
    }
  }, [project?.id, authBusyApp])

  useEffect(() => {
    if (nav.selection !== 'm:schedules') return
    const scheduled = (project.sources ?? []).some(
      (source) =>
        source.kind === 'browser' && source.enabled !== false && source.scheduleEnabled === true
    )
    if (!scheduled) onSelect('m:project')
  }, [nav.selection, project.sources, onSelect])




  // Resolve genuine Slack team ID strictly for THIS card / profile, without cross-profile leakage
  const effectiveSlackTeamId = useMemo(() => {
    if (project?.teamId && /^T[A-Z0-9]+$/i.test(project.teamId)) {
      return project.teamId
    }
    const realWs = targetProfile?.apps?.slack?.availableWorkspaces?.find(
      (w) => w.teamId && /^T[A-Z0-9]+$/i.test(w.teamId)
    )
    if (realWs?.teamId) {
      return realWs.teamId
    }
    return ''
  }, [project?.teamId, targetProfile])

  // Auto-heal project teamId if placeholder
  useEffect(() => {
    if (!project || !effectiveSlackTeamId) return
    const isPlaceholder = !project.teamId || !/^T[A-Z0-9]+$/i.test(project.teamId)
    if (isPlaceholder && effectiveSlackTeamId) {
      const realWs = targetProfile?.apps?.slack?.availableWorkspaces?.find(
        (w) => w.teamId === effectiveSlackTeamId
      )
      void window.api?.dashboard?.upsertProject?.({
        project: {
          ...project,
          teamId: effectiveSlackTeamId,
          teamName: realWs?.teamName || project.teamName || 'Slack Workspace'
        }
      }).then(() => {
        void useDashboardStore.getState().loadSnapshot()
      }).catch(() => undefined)
    }
  }, [project?.id, project?.teamId, effectiveSlackTeamId, targetProfile])

  const isEmbedActive = useMemo(() => {
    if (nav.openGroup === 'xomni' && sel && isSocialChatId(sel) && splitMode !== 'agent') {
      return true
    }
    if (nav.openGroup !== 'slack') return false
    if (channelPickerSourceId || controlSource) return false
    if (!sel) {
      return (
        slackViewMode === 'live' &&
        Boolean(cardAuthenticated === true || effectiveSlackTeamId || project.teamId || channels.teamConnected)
      )
    }
    if (sel.startsWith('c:teams') || sel.startsWith('c:whatsapp')) return true
    if (sel.startsWith('c:preset:') || sel.startsWith('c:link:') || sel.startsWith('c:custom:')) return true
    if (isGlobalWorkspaceId(sel)) return true
    const isWholeWorkspace = sel === 's:team' || sel === 's:client' || !isChannelId(sel)
    if (isWholeWorkspace && slackViewMode === 'live') {
      return Boolean(cardAuthenticated === true || effectiveSlackTeamId || project.teamId || channels.teamConnected)
    }
    return false
  }, [
    nav.openGroup,
    sel,
    splitMode,
    channelPickerSourceId,
    controlSource,
    slackViewMode,
    cardAuthenticated,
    effectiveSlackTeamId,
    project.teamId,
    channels.teamConnected
  ])

  useEffect(() => {
    if (nav.openGroup === 'dash' || !isEmbedActive || splitMode === 'agent') {
      void window.api?.profiles?.setEmbedVisible?.(false)
      if (splitMode !== 'agent') {
        void window.api?.profiles?.clearCardSlackEmbed?.()
      }
    } else {
      void window.api?.profiles?.setEmbedVisible?.(true)
    }
  }, [nav.openGroup, sel, channelPickerSourceId, controlSource, isEmbedActive, splitMode])

  const handleStartCardAppLogin = async (
    projectId?: string,
    profileId?: string,
    appId?: 'slack' | 'teams' | 'whatsapp'
  ) => {
    if (!projectId || !profileId || !appId) return
    setAuthBusyApp(appId)
    setAuthError(null)
    try {
      if (window.api?.profiles?.startCardAppLogin) {
        await window.api.profiles.startCardAppLogin({
          projectId,
          profileId,
          appId
        })
      } else if (window.api?.profiles?.startAppLogin) {
        await window.api.profiles.startAppLogin(profileId, appId)
      }
      const isAuth = await window.api.dashboard.checkCardAuth({ projectId, appId })
      setCardAuth((prev) => ({ ...prev, [appId]: Boolean(isAuth) }))
      if (appId === 'slack') {
        setCardAuthenticated(Boolean(isAuth))
      }
      if (isAuth) {
        await useDashboardStore.getState().loadSnapshot()
        const currentProject =
          useDashboardStore
            .getState()
            .snapshot?.projects.find((p) => p.project.id === projectId)?.project ?? project
        let existingSource = (currentProject.sources ?? []).find(
          (s) => s.kind === 'browser' && s.platform === appId && s.enabled !== false
        )
        if (!existingSource) {
          const now = new Date().toISOString()
          const newSourceId = `src-${appId}-${Date.now()}`
          const defaultWsName =
            appId === 'teams' ? 'Microsoft Teams' : appId === 'whatsapp' ? 'WhatsApp' : 'Slack Workspace'
          const newSource: ProjectSource = {
            id: newSourceId,
            kind: 'browser',
            platform: appId,
            profileId,
            workspaceId: appId === 'slack' ? (effectiveSlackTeamId || currentProject.teamId || 'team') : appId,
            workspaceName: currentProject.teamName || defaultWsName,
            channels: [],
            role: 'client',
            enabled: true,
            backfillDays: 7,
            status: 'connected',
            selectionMode: 'include',
            createdAt: now,
            updatedAt: now
          }
          existingSource = newSource
          await useDashboardStore.getState().upsertProject({
            ...currentProject,
            sources: [...(currentProject.sources ?? []), newSource]
          })
          await useDashboardStore.getState().loadSnapshot()
        }
        if (existingSource && !existingSource.channelsReviewedAt) {
          setChannelPickerSourceId(existingSource.id)
        }
      }
    } catch (err) {
      console.error('Card app login error', err)
      setAuthError(String(err))
    } finally {
      setAuthBusyApp(null)
    }
  }

  const primarySource =
    (project.sources ?? []).find((s) => s.platform === 'slack' && s.enabled !== false) ||
    project.sources?.[0] ||
    null

  const controlModalElement = (
    <PlatformControlModal
      open={Boolean(controlSource)}
      project={project}
      source={controlSource}
      onClose={() => setControlSource(null)}
      onSaved={() => {
        void useDashboardStore.getState().loadSnapshot()
      }}
    />
  )

  // Dashboard brings its own scroll surface and width; the generic panel header
  // would repeat the project name above the freshness line.
  if (nav.openGroup === 'dash') {
    return (
      <section className="ws-content is-bare" aria-label="Dashboard">
        <DashboardPage
          view={view}
          summary={summary}
          project={project}
          snapshot={snapshot}
          syncing={syncing}
          onSync={onSync}
          onOpenSettings={onOpenSettings}
          onSelect={onSelect}
          onOpenControl={() => {
            if (primarySource) setControlSource(primarySource)
            else onOpenSettings()
          }}
        />
        {controlModalElement}
      </section>
    )
  }

  let body: React.ReactNode
  let bare = false

  if (nav.openGroup === 'xomni') {
    if (xomniModeOf(nav) === 'schedules') {
      body = <SchedulesPage />
      bare = false
    } else {
      bare = true
      if (nav.selection && isSocialChatId(nav.selection)) {
      const sourceId = socialSourceIdOf(nav.selection)
      let targetSource = (project.sources ?? []).find((s) => s.id === sourceId) ?? null
      if (!targetSource && sourceId.startsWith('src-synth-')) {
        const platform = sourceId.includes('teams') ? 'teams' : sourceId.includes('whatsapp') ? 'whatsapp' : 'slack'
        targetSource = {
          id: sourceId,
          kind: 'browser',
          platform,
          profileId: project.profileId,
          workspaceId: platform === 'slack' ? (effectiveSlackTeamId || project.teamId || 'team') : `${platform}-main`,
          workspaceName:
            platform === 'teams'
              ? 'Microsoft Teams'
              : platform === 'whatsapp'
                ? 'WhatsApp'
                : (project.teamName || 'Slack Workspace'),
          channels: [],
          role: 'ours',
          enabled: true,
          status: 'connected',
          backfillDays: 7,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      } else if (!targetSource) {
        const lowerId = sourceId.toLowerCase()
        const platform = lowerId.includes('teams') ? 'teams' : lowerId.includes('whatsapp') ? 'whatsapp' : 'slack'
        const existingForPlatform = (project.sources ?? []).find(
          (s) =>
            (s.platform || 'slack').toLowerCase() === platform &&
            s.enabled !== false &&
            !(s.role === 'ours' && (s.id === 'src-agentwork' || s.workspaceId === 'T_AGENTWORK'))
        )
        if (existingForPlatform) {
          targetSource = existingForPlatform
        } else {
          targetSource = {
            id: sourceId,
            kind: 'browser',
            platform,
            profileId: project.profileId,
            workspaceId: platform === 'slack' ? (effectiveSlackTeamId || project.teamId || 'team') : `${platform}-main`,
            workspaceName:
              platform === 'teams'
                ? 'Microsoft Teams'
                : platform === 'whatsapp'
                  ? 'WhatsApp'
                  : (project.teamName || 'Slack Workspace'),
            channels: [],
            role: 'ours',
            enabled: true,
            status: 'connected',
            backfillDays: 7,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        }
      }
      const socialAppId: 'slack' | 'teams' | 'whatsapp' =
        (targetSource?.platform as any) === 'teams'
          ? 'teams'
          : (targetSource?.platform as any) === 'whatsapp'
            ? 'whatsapp'
            : 'slack'

      const embedNode = (
        <CardLiveSlackEmbed
          key={`xomni-split-embed-${socialAppId}-${project.id}`}
          appId={socialAppId}
          projectId={project.id}
          profileId={targetProfile?.id}
          teamId={
            socialAppId === 'slack'
              ? (effectiveSlackTeamId ||
                (project.teamId &&
                !project.teamId.startsWith('team-') &&
                !project.teamId.startsWith('pending-') &&
                project.teamId !== 'team'
                  ? project.teamId
                  : undefined))
              : undefined
          }
          hidden={Boolean(channelPickerSourceId) || Boolean(controlSource)}
        />
      )
      body = (
        <PlatformSplitContainer
          appId={socialAppId}
          embedNode={embedNode}
          splitMode={splitMode}
          splitRatio={splitRatio}
          onSplitRatioChange={setSplitRatio}
          project={project}
          summary={summary}
          identity={identity}
          chatDraft={chatDraft}
          onConsumeChatDraft={onConsumeChatDraft}
          onOpenSettings={onOpenSettings}
          onOpenControl={(_sid) => {
            if (targetSource) setControlSource(targetSource)
            else if (primarySource) setControlSource(primarySource)
          }}
          onSelect={onSelect}
          primarySource={primarySource}
          effectiveSlackTeamId={effectiveSlackTeamId}
          targetSocialSource={targetSource}
          backgroundColor={socialAppId === 'whatsapp' ? '#111b21' : undefined}
          isSocialChat={true}
        />
      )
      bare = true
    } else {
      body = (
        <AgentChatPanel
          key={summary.projectId}
          projectName={identity.name}
          projectId={summary.projectId}
          mode={xomniModeOf(nav)}
          sources={project.sources}
          initialQuestion={chatDraft}
          onConsumeInitial={onConsumeChatDraft}
          onOpenSettings={onOpenSettings}
          onOpenControl={() => {
            if (primarySource) setControlSource(primarySource)
          }}
          onOpenSource={(ref) => {
            // Always navigate to the channel; the Slack tab consumes this
            // target and scrolls/flashes when the message is loaded.
            requestMessageJump({
              projectId: summary.projectId,
              source: ref.source,
              channelId: ref.channelId,
              ts: ref.ts
            })
            onSelect(
              `c:${ref.source === 'ours' ? 'team' : 'client'}:${ref.channelId}` as SelectionId
            )
          }}
        />
      )
      bare = true
    }
  }
} else if (nav.openGroup === 'slack') {
    if (sel && isGlobalWorkspaceId(sel)) {
      // Global workspace selected: mount real live Slack WebContentsView inside this card
      const [, pId, tId] = sel.split(':')

      const embedNode = (
        <CardLiveSlackEmbed
          key={`global-embed:${pId}:${tId}`}
          profileId={pId}
          teamId={tId}
          appId="slack"
          hidden={Boolean(channelPickerSourceId) || splitMode === 'agent'}
        />
      )
      body = (
        <PlatformSplitContainer
          appId="slack"
          embedNode={embedNode}
          splitMode={splitMode}
          splitRatio={splitRatio}
          onSplitRatioChange={setSplitRatio}
          project={project}
          summary={summary}
          identity={identity}
          chatDraft={chatDraft}
          onConsumeChatDraft={onConsumeChatDraft}
          onOpenSettings={onOpenSettings}
          onOpenControl={(_sid) => {
            if (primarySource) setControlSource(primarySource)
            else onOpenSettings()
          }}
          onSelect={onSelect}
          primarySource={primarySource}
          effectiveSlackTeamId={effectiveSlackTeamId}
        />
      )
    } else if (sel && (sel.startsWith('c:preset:') || sel.startsWith('c:link:') || sel.startsWith('c:custom:'))) {
      let url = 'https://google.com'
      let name = 'Web Tool'
      let icon = '🌐'
      let linkKey: string = sel

      if (sel.startsWith('c:preset:')) {
        const presetId = sel.replace('c:preset:', '')
        linkKey = presetId
        const presetItem = BASE_APP_PRESETS.full.find((p) => p.id === presetId)
        url = presetItem?.url || 'https://google.com'
        name = presetItem?.name || presetId
        icon = presetItem?.icon || '🌐'
      } else {
        const linkId = sel.replace(/^c:(link|custom):/, '')
        linkKey = linkId
        const found = (targetProfile?.customLinks ?? []).find((l) => l.id === linkId)
        if (found) {
          url = found.url
          name = found.name
          icon = '🔗'
        }
      }

      const handleReload = () => {
        void window.api?.profiles?.reloadCardEmbed?.()
      }

      body = (
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', flex: '1 1 0%', minHeight: 0, background: 'var(--bg-page)' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '6px 14px',
            background: 'var(--surface)',
            borderBottom: '1px solid var(--border)',
            fontSize: 12,
            color: 'var(--text)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16 }}>{icon}</span>
              <span style={{ fontWeight: 650, color: '#f8fafc' }}>{name}</span>
              <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>· {url}</span>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                color: '#4ade80',
                background: 'rgba(74, 222, 128, 0.1)',
                padding: '2px 7px',
                borderRadius: 12,
                fontWeight: 600
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80' }} />
                Web Tool
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={handleReload}
                style={{
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#cbd5e1',
                  fontSize: 11,
                  borderRadius: 6,
                  padding: '3px 9px',
                  cursor: 'pointer'
                }}
                title="Reload page"
              >
                Reload
              </button>
              <button
                type="button"
                onClick={() => window.open(url, '_blank')}
                style={{
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#cbd5e1',
                  fontSize: 11,
                  borderRadius: 6,
                  padding: '3px 9px',
                  cursor: 'pointer'
                }}
                title="Open in external browser"
              >
                Open in Browser ↗
              </button>
            </div>
          </div>
          <div style={{ flex: '1 1 0%', minHeight: 0, height: '100%', width: '100%', position: 'relative' }}>
            <CardLiveWebEmbed
              projectId={project.id}
              profileId={targetProfile?.id}
              linkId={linkKey}
              url={url}
              hidden={Boolean(channelPickerSourceId)}
            />
          </div>
        </div>
      )
    } else if (sel && sel.startsWith('c:teams')) {
      const embedNode = (
        <CardLiveSlackEmbed
          key={`live-embed-teams-${project.id}`}
          appId="teams"
          projectId={project.id}
          profileId={targetProfile?.id}
          hidden={Boolean(channelPickerSourceId) || Boolean(controlSource) || splitMode === 'agent'}
        />
      )
      body = (
        <PlatformSplitContainer
          appId="teams"
          embedNode={embedNode}
          splitMode={splitMode}
          splitRatio={splitRatio}
          onSplitRatioChange={setSplitRatio}
          project={project}
          summary={summary}
          identity={identity}
          chatDraft={chatDraft}
          onConsumeChatDraft={onConsumeChatDraft}
          onOpenSettings={onOpenSettings}
          onOpenControl={(_sid) => {
            const teamsSrc = (project.sources ?? []).find((s) => (s.platform || '').toLowerCase() === 'teams')
            if (teamsSrc) setControlSource(teamsSrc)
            else if (primarySource) setControlSource(primarySource)
          }}
          onSelect={onSelect}
          primarySource={primarySource}
        />
      )
    } else if (sel && sel.startsWith('c:whatsapp')) {
      const embedNode = (
        <CardLiveSlackEmbed
          key={`live-embed-whatsapp-${project.id}`}
          appId="whatsapp"
          projectId={project.id}
          profileId={targetProfile?.id}
          hidden={Boolean(channelPickerSourceId) || Boolean(controlSource) || splitMode === 'agent'}
        />
      )
      body = (
        <PlatformSplitContainer
          appId="whatsapp"
          embedNode={embedNode}
          splitMode={splitMode}
          splitRatio={splitRatio}
          onSplitRatioChange={setSplitRatio}
          project={project}
          summary={summary}
          identity={identity}
          chatDraft={chatDraft}
          onConsumeChatDraft={onConsumeChatDraft}
          onOpenSettings={onOpenSettings}
          onOpenControl={(_sid) => {
            const waSrc = (project.sources ?? []).find((s) => (s.platform || '').toLowerCase() === 'whatsapp')
            if (waSrc) setControlSource(waSrc)
            else if (primarySource) setControlSource(primarySource)
          }}
          onSelect={onSelect}
          primarySource={primarySource}
          backgroundColor="#111b21"
        />
      )
    } else if (
      cardAuthenticated === false ||
      (cardAuthenticated === null && !channels.teamConnected && targetProfile?.apps?.slack?.sessionStatus === 'not-signed-in')
    ) {
      body = (
        <div className="ws-agent" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          <div className="ws-agent-empty" style={{ maxWidth: 440, padding: 24, textAlign: 'center' }}>
            <span className="ws-agent-empty-icon" style={{ display: 'inline-flex', padding: 12, background: 'rgba(234, 179, 8, 0.15)', borderRadius: 16 }}>
              <NavIcon name="slack" />
            </span>
            <h3 style={{ margin: '14px 0 6px', fontSize: 18, color: '#f8fafc', fontWeight: 650 }}>
              Slack Workspace
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
              Sign in with Google OAuth in Chrome to connect this project card to your Slack workspace.
            </p>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 18 }}>
              Associated Profile: <strong style={{ color: '#cbd5e1' }}>{targetProfile?.displayName}</strong>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                disabled={authBusyApp === 'slack'}
                onClick={() => void handleStartCardAppLogin(project.id, targetProfile?.id, 'slack')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '9px 20px',
                  fontSize: 13,
                  fontWeight: 650,
                  borderRadius: 8,
                  background: 'color-mix(in srgb, var(--accent) 30%, #fff 10%)',
                  border: '1px solid var(--accent)',
                  color: '#fff',
                  cursor: 'pointer',
                  width: '100%',
                  maxWidth: 270
                }}
              >
                <span style={{ fontSize: 15 }}>🌐</span>
                <span>{authBusyApp === 'slack' ? 'Opening Chrome for Google OAuth…' : 'Sign in with Google for Slack'}</span>
              </button>
            </div>
            {authBusyApp === 'slack' && (
              <p style={{ color: '#cbd5e1', fontSize: 12, marginTop: 12 }}>
                Finish Google sign-in in Chrome popup, then return here.
              </p>
            )}
            {authError && authBusyApp === 'slack' && (
              <p style={{ color: '#f87171', fontSize: 12, marginTop: 12 }}>{authError}</p>
            )}
          </div>
        </div>
      )
    } else {
      const source = slackSourceOf(nav) === 'team' ? 'ours' : 'client'
      const listed = channels[connectorOfSelection(sel) === 'team' ? 'team' : 'client']
      const isWholeWorkspace = sel === 's:team' || sel === 's:client' || !isChannelId(sel)

      if (isWholeWorkspace && slackViewMode === 'live' && (cardAuthenticated === true || effectiveSlackTeamId || project.teamId || channels.teamConnected)) {
        const embedNode = (
          <CardLiveSlackEmbed
            projectId={project.id}
            appId="slack"
            profileId={targetProfile?.id}
            hidden={Boolean(channelPickerSourceId) || splitMode === 'agent'}
            teamId={
              effectiveSlackTeamId ||
              (project.teamId &&
              !project.teamId.startsWith('team-') &&
              !project.teamId.startsWith('pending-') &&
              project.teamId !== 'team'
                ? project.teamId
                : undefined)
            }
          />
        )
        body = (
          <PlatformSplitContainer
            appId="slack"
            embedNode={embedNode}
            splitMode={splitMode}
            splitRatio={splitRatio}
            onSplitRatioChange={setSplitRatio}
            project={project}
            summary={summary}
            identity={identity}
            chatDraft={chatDraft}
            onConsumeChatDraft={onConsumeChatDraft}
            onOpenSettings={onOpenSettings}
            onOpenControl={(_sid) => {
              if (primarySource) setControlSource(primarySource)
              else onOpenSettings()
            }}
            onSelect={onSelect}
            primarySource={primarySource}
            effectiveSlackTeamId={effectiveSlackTeamId}
          />
        )
      } else {
        body = (
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
            {isWholeWorkspace && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                padding: '4px 14px',
                background: 'rgba(255, 255, 255, 0.02)',
                borderBottom: '1px solid rgba(255, 255, 255, 0.06)'
              }}>
                <div style={{ display: 'flex', background: 'rgba(0,0,0,0.3)', borderRadius: 6, padding: 2 }}>
                  <button
                    type="button"
                    onClick={() => setSlackViewMode('live')}
                    style={{
                      padding: '3px 8px',
                      fontSize: 11,
                      fontWeight: 600,
                      border: 'none',
                      borderRadius: 4,
                      background: 'transparent',
                      color: '#fff',
                      cursor: 'pointer'
                    }}
                  >
                    Live Embed
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlackViewMode('messages')}
                    style={{
                      padding: '3px 8px',
                      fontSize: 11,
                      fontWeight: 600,
                      border: 'none',
                      borderRadius: 4,
                      background: 'var(--accent)',
                      color: '#fff',
                      cursor: 'pointer'
                    }}
                  >
                    Messages
                  </button>
                </div>
              </div>
            )}
            <div style={{ flex: 1, minHeight: 0 }}>
              <SlackChatTab
                key={`${source}:${sel ?? 'all'}`}
                projectId={summary.projectId}
                source={source}
                lockedChannel={
                  sel && isChannelId(sel)
                    ? (() => {
                        const id = channelIdOf(sel)
                        const entry = listed?.entries.find((ch) => ch.id === id)
                        const watched = identity.channels.find((c) => c.channelId === id)
                        return { id, name: entry?.name ?? watched?.channelName ?? id }
                      })()
                    : null
                }
              />
            </div>
          </div>
        )
      }
    }
    bare = true
  } else if (nav.openGroup === 'settings') {
    body = <ProjectSettingsTab project={project} />
    bare = true
  } else if (nav.openGroup === 'viz') {
    body = (
      <CentreVisuals
        visuals={centre.visuals}
        only={sel && isVisualId(sel) ? visualKeyOf(sel) : undefined}
      />
    )
  } else if (nav.openGroup === 'info') {
    if (sel && isDetailId(sel)) {
      body = <DetailBody data={rightSidebar} detailKey={detailKeyOf(sel)} />
    } else if (sel && isGuideId(sel)) {
      body = <GuideDetailBody data={leftSidebar} section={guideSectionOf(sel)} />
    } else {
      // Project info has no body of its own — only rows do. Reaching it from
      // the rail before picking a row must not pretend to be the Dashboard.
      body = (
        <p className="ws-empty">
          Pick a row under Project info — needs reply, blockers, requirements, history — to see what
          this card has learned.
        </p>
      )
    }
  } else {
    // dash — the project overview
    body = <CentreContent centre={centre} />
  }

  const channelPickerElement = channelPickerSourceId
    ? (() => {
        const pickerSource = (project.sources ?? []).find(
          (source) => source.id === channelPickerSourceId
        )
        if (!pickerSource) return null
        return (
          <SourceChannelPicker
            projectId={project.id}
            source={pickerSource}
            open={true}
            onClose={() => {
              setChannelPickerSourceId(null)
            }}
            onSaved={() => {
              void useDashboardStore.getState().loadSnapshot()
              setChannelPickerSourceId(null)
            }}
          />
        )
      })()
    : null

  if (bare) {
    return (
      <>
        <section
          className="ws-content is-bare"
          aria-label={title}
          style={{ flex: '1 1 0%', height: '100%', minHeight: 0, width: '100%' }}
        >
          {body}
        </section>
        {channelPickerElement}
        {controlModalElement}
      </>
    )
  }

  return (
    <>
      <section
        className="ws-content"
        aria-label={title}
        style={{ flex: '1 1 0%', height: '100%', minHeight: 0, width: '100%' }}
      >
        <div className="ws-content-scroll">
          <div className="ws-content-inner">
            <p className="ws-content-eyebrow">{identity.name}</p>
            <h4 className="ws-content-title">{title}</h4>
            <p className="ws-content-desc">{desc}</p>
            <div className="ws-content-body">{body}</div>
          </div>
        </div>
      </section>
      {channelPickerElement}
      {controlModalElement}
    </>
  )
}
