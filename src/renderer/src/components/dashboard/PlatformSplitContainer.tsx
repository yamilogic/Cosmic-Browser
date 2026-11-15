import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import type { CardView, CardSummary } from './card-view'
import type {
  DashboardProject,
  ProjectSource
} from '../../../../shared/dashboard-contract'
import AgentChatPanel from './AgentChatPanel'
import { requestMessageJump } from './jump-to-message'
import { useDashboardStore, type SplitViewMode } from '../../hooks/useDashboard'
import type { SelectionId } from './workspace-nav'

export interface PlatformSplitContainerProps {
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

export function PlatformSplitContainer({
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
  // In non-social mode (e.g. My Accounts / Slack tab):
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

export default PlatformSplitContainer
