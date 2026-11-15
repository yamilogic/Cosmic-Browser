import React from 'react'
import type {
  DashboardProjectChatStatus,
  ProjectSource,
  ProjectSourceChannel
} from '../../../../../shared/dashboard-contract'
import { SidebarPanelIcon } from '../../SidebarPanelIcon'
import { formatShortModelName, modelSourceLabel } from './chat-helpers'

export interface ChatHeadProps {
  projectName: string
  mode: string
  socialSource?: ProjectSource | null
  sources?: ProjectSource[]
  isSplitMode: boolean
  activeChanDisplay: { symbol: string; cleanName: string; fullName: string; isDm: boolean } | null
  activeChannel: ProjectSourceChannel | null
  onBack?: () => void
  onOpenLiveEmbed?: () => void
  status: DashboardProjectChatStatus | null
  keyMissing: boolean
  openModelSettings: () => void
  messagesCount: number
  confirmClear: boolean
  setConfirmClear: (confirm: boolean) => void
  clearChat: () => void
  streaming: boolean
  onOpenFull?: () => void
  onToggleSidebar?: () => void
}

export const ChatHead: React.FC<ChatHeadProps> = ({
  projectName,
  mode,
  socialSource,
  sources,
  isSplitMode,
  activeChanDisplay,
  activeChannel,
  onBack,
  onOpenLiveEmbed,
  status,
  keyMissing,
  openModelSettings,
  messagesCount,
  confirmClear,
  setConfirmClear,
  clearChat,
  streaming,
  onOpenFull,
  onToggleSidebar
}) => {
  return (
    <>
      <header className="chat-head">
        <div className="chat-head-main">
          {mode === 'social' && socialSource ? (() => {
            const platform = (socialSource.platform || 'slack').toLowerCase()
            const pName = platform === 'teams' ? 'Teams' : platform === 'whatsapp' ? 'WhatsApp' : 'Slack'
            const platformLabel = platform === 'teams' ? 'Teams Agent' : platform === 'whatsapp' ? 'WhatsApp Agent' : 'Slack Agent'
            const platformBadge = platform === 'teams' ? 'TEAMS AGENT' : platform === 'whatsapp' ? 'WHATSAPP AGENT' : 'SLACK AGENT'

            const rawWsName = socialSource.workspaceName?.trim()
            const workspaceName =
              rawWsName && rawWsName.toLowerCase() !== 'agentwork'
                ? rawWsName
                : platform === 'teams'
                  ? 'Microsoft Teams'
                  : platform === 'whatsapp'
                    ? 'WhatsApp'
                    : 'Slack Workspace'

            const fullTitle = `🤖 ${platformLabel} · ${workspaceName}${activeChanDisplay ? ` · ${activeChanDisplay.fullName}` : ' · All Channels'}`
            const displayTitle = isSplitMode
              ? `🤖 ${platformLabel} · ${activeChanDisplay ? activeChanDisplay.fullName : workspaceName}`
              : fullTitle

            return (
              <>
                <div className="chat-head-title-row" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 0 }}>
                  <h3
                    className="chat-head-title"
                    style={{
                      margin: 0,
                      fontSize: 13.5,
                      fontWeight: 650,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      minWidth: 0,
                      maxWidth: isSplitMode ? '220px' : '450px'
                    }}
                    title={fullTitle}
                  >
                    {displayTitle}
                  </h3>
                  <span
                    className="chat-platform-badge"
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 4,
                      background:
                        platform === 'teams'
                          ? 'rgba(59, 130, 246, 0.2)'
                          : platform === 'whatsapp'
                            ? 'rgba(34, 197, 94, 0.2)'
                            : 'rgba(168, 85, 247, 0.2)',
                      color:
                        platform === 'teams'
                          ? '#93c5fd'
                          : platform === 'whatsapp'
                            ? '#86efac'
                            : '#c084fc',
                      textTransform: 'uppercase',
                      flexShrink: 0
                    }}
                  >
                    {platformBadge}
                  </span>
                  {activeChannel && (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 4,
                        background: activeChannel.agentWrite ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                        color: activeChannel.agentWrite ? '#4ade80' : '#94a3b8',
                        flexShrink: 0
                      }}
                    >
                      {activeChannel.agentWrite ? 'WRITE ENABLED' : 'READ MONITORED'}
                    </span>
                  )}
                </div>
                {!isSplitMode && (
                  <span className="chat-head-sub">
                    Autonomous AI agent managing your {pName} channels, messages, and responses.
                  </span>
                )}
              </>
            )
          })() : (
            <>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0 }}>
                {onBack && (
                  <button
                    type="button"
                    className="btn ghost icon-btn"
                    onClick={onBack}
                    title="Back to Projects & Profiles"
                    aria-label="Back to projects"
                    style={{
                      padding: '3px 6px',
                      fontSize: '12px',
                      color: '#94a3b8',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '5px',
                      marginTop: '1px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <h3 className="chat-head-title" style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span style={{ fontSize: '15px', flexShrink: 0 }}>🤖</span>
                    <span style={{ fontWeight: 700, color: '#f8fafc', flexShrink: 0 }}>Xomni</span>
                    <span style={{ color: '#64748b', fontWeight: 400, flexShrink: 0 }}>—</span>
                    <span
                      style={{
                        color: '#c084fc',
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: 'min(380px, 45vw)'
                      }}
                      title={projectName}
                    >
                      {projectName}
                    </span>
                  </h3>
                  <span className="chat-head-sub" style={{ fontSize: '11px', color: '#94a3b8', lineHeight: 1.3 }}>
                    Chat with {projectName} · CrewAI Master Supervisor · Cross-platform agent
                  </span>
                </div>
              </div>
              {sources && sources.length > 0 && (() => {
                const seenChips = new Set<string>()
                return (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                    {sources
                      .filter(
                        (s) =>
                          s.enabled !== false &&
                          s.role !== 'ours' &&
                          (s.platform === 'slack' ||
                            s.platform === 'teams' ||
                            s.platform === 'whatsapp' ||
                            s.kind === 'token' ||
                            (s.kind === 'browser' && !s.url?.includes('google')))
                      )
                      .filter((s) => {
                        const plat = (s.platform || 'slack').toLowerCase()
                        const key = s.workspaceId ? `${plat}:${s.workspaceId}` : s.id
                        if (seenChips.has(key)) return false
                        seenChips.add(key)
                        return true
                      })
                      .map((s) => {
                        const plat = (s.platform || 'slack').toLowerCase()
                        const rawName = s.workspaceName?.trim()
                        const chipName =
                          rawName && rawName.toLowerCase() !== 'agentwork'
                            ? rawName
                            : plat === 'teams'
                              ? 'Teams'
                              : plat === 'whatsapp'
                                ? 'WhatsApp'
                                : 'Slack Workspace'
                        return (
                          <span
                            key={s.id}
                            style={{
                              fontSize: 10,
                              fontWeight: 650,
                              padding: '1px 6px',
                              borderRadius: 4,
                              background:
                                plat === 'slack'
                                  ? 'rgba(168, 85, 247, 0.15)'
                                  : plat === 'teams'
                                    ? 'rgba(59, 130, 246, 0.15)'
                                    : 'rgba(34, 197, 94, 0.15)',
                              color:
                                plat === 'slack'
                                  ? '#c084fc'
                                  : plat === 'teams'
                                    ? '#93c5fd'
                                    : '#86efac',
                              border:
                                plat === 'slack'
                                  ? '1px solid rgba(168, 85, 247, 0.3)'
                                  : plat === 'teams'
                                    ? '1px solid rgba(59, 130, 246, 0.3)'
                                    : '1px solid rgba(34, 197, 94, 0.3)'
                            }}
                          >
                            {plat === 'slack' ? '⚡ Slack' : plat === 'teams' ? '👥 Teams' : '📱 WhatsApp'}: {chipName}
                          </span>
                        )
                      })}
                  </div>
                )
              })()}
            </>
          )}
        </div>
        <div className="chat-head-actions">
          {mode === 'social' && onOpenLiveEmbed && !isSplitMode && (
            <button
              type="button"
              className="chat-action-btn chat-live-embed-btn"
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: 6,
                padding: '4px 10px',
                color: '#cbd5e1',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                flexShrink: 0
              }}
              onClick={onOpenLiveEmbed}
              title="Open live web embed view for this account"
            >
              <span style={{ fontSize: 13 }}>🌐</span>
              <span>Live Embed</span>
            </button>
          )}
          {status ? (
            status.hasKey ? (
              <button
                type="button"
                className="chat-model-chip"
                data-testid="chat-model-chip"
                data-model-source={status.modelSource}
                aria-label={`Model ${status.model}, ${modelSourceLabel(status.modelSource)}. Open AI settings.`}
                title={`Model: ${status.model} (${modelSourceLabel(status.modelSource)}). Key: ${status.keySource}. Open AI settings.`}
                onClick={openModelSettings}
              >
                <span className="chat-model-name" title={status.model}>
                  {formatShortModelName(status.model)}
                </span>
                <span className={`chat-model-source is-${status.modelSource}`}>
                  {modelSourceLabel(status.modelSource)}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="chat-model-chip is-missing"
                onClick={openModelSettings}
              >
                No AI key
              </button>
            )
          ) : null}
          {messagesCount > 0 && !confirmClear ? (
            <button
              type="button"
              className="chat-clear"
              onClick={() => setConfirmClear(true)}
              disabled={streaming}
            >
              Clear chat
            </button>
          ) : null}
          {confirmClear ? (
            <span className="chat-confirm" role="alert">
              Clear chat?
              <button type="button" className="chat-confirm-yes" onClick={clearChat}>
                Clear
              </button>
              <button
                type="button"
                className="chat-confirm-no"
                onClick={() => setConfirmClear(false)}
              >
                Cancel
              </button>
            </span>
          ) : null}
          {onOpenFull && (
            <button
              type="button"
              className="chat-action-btn"
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: 6,
                padding: '4px 7px',
                color: '#cbd5e1',
                fontSize: 11,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center'
              }}
              onClick={onOpenFull}
              title="Open full page chat"
              aria-label="Open full page chat"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
              </svg>
            </button>
          )}
          {onToggleSidebar && (
            <button
              type="button"
              className="chat-action-btn"
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: 6,
                padding: '4px 7px',
                color: '#cbd5e1',
                fontSize: 11,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center'
              }}
              onClick={onToggleSidebar}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <SidebarPanelIcon collapsed={false} />
            </button>
          )}
        </div>
      </header>

      {keyMissing ? (
        <div className="chat-key" role="status">
          <span>No AI key is set for this project. Answers are paused.</span>
          <button type="button" onClick={openModelSettings}>
            Open AI settings
          </button>
        </div>
      ) : null}
    </>
  )
}
