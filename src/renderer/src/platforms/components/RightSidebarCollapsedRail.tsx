import React from 'react'

export interface RightSidebarCollapsedRailProps {
  onToggleOpen?: () => void
  onSelectView: (view: 'tab' | 'agent') => void
  activeTabTitle?: string
  platformIcon: string
  resolvedAgentTitle: string
  projectName?: string | null
  isDashboard?: boolean
  onOpenDashboardEdit?: () => void
  onOpenDashboardSettings?: () => void
  onOpenProjectSettings?: () => void
  onOpenProjectCardLogs?: () => void
  onOpenProjectObservability?: () => void
  onOpenTabObservability?: (
    initialTab?: 'apis' | 'storage' | 'security',
    scope?: 'tab' | 'project'
  ) => void
  railBtnStyle: React.CSSProperties
}

export const RightSidebarCollapsedRail: React.FC<RightSidebarCollapsedRailProps> = ({
  onToggleOpen,
  onSelectView,
  activeTabTitle,
  platformIcon,
  resolvedAgentTitle,
  projectName,
  isDashboard,
  onOpenDashboardEdit,
  onOpenDashboardSettings,
  onOpenProjectSettings,
  onOpenProjectCardLogs,
  onOpenProjectObservability,
  onOpenTabObservability,
  railBtnStyle
}) => {
  return (
    <aside
      className="right-tab-action-sidebar is-collapsed"
      style={{
        width: 44,
        minWidth: 44,
        maxWidth: 44,
        height: '100%',
        background: '#16171d',
        borderLeft: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '10px 0',
        gap: 8,
        position: 'relative',
        zIndex: 20,
        userSelect: 'none',
        flexShrink: 0
      }}
      aria-label="Tab Actions and Agent Sidebar (Collapsed)"
    >
      {/* Button 1: Current Tab */}
      <button
        type="button"
        className="right-rail-icon-btn"
        data-testid="right-rail-tab-btn"
        onClick={() => {
          onSelectView('tab')
          onToggleOpen?.()
        }}
        title={`Current Tab: ${activeTabTitle || 'Platform Webview'} (Click to open Tab Tools)`}
        aria-label="Open Current Tab tools"
        style={railBtnStyle}
      >
        <span>{platformIcon}</span>
      </button>

      {/* Button 2: Current Agent */}
      <button
        type="button"
        className="right-rail-icon-btn"
        data-testid="right-rail-agent-btn"
        onClick={() => {
          onSelectView('agent')
          onToggleOpen?.()
        }}
        title={`Current Agent: ${resolvedAgentTitle} · ${projectName || 'Project'} (Click to view Agent Info)`}
        aria-label="Open Current Agent info"
        style={railBtnStyle}
      >
        <span>🤖</span>
      </button>

      {/* Button 3 (Dashboard Only): Dashboard Edit */}
      {isDashboard && (onOpenDashboardEdit || onOpenDashboardSettings) && (
        <button
          type="button"
          className="right-rail-icon-btn right-rail-dashboard-edit-btn"
          data-testid="right-rail-dashboard-edit-btn"
          onClick={onOpenDashboardEdit || onOpenDashboardSettings}
          title="Dashboard Edit: Manage visible cards & rule overrides"
          aria-label="Open Dashboard Edit"
          style={railBtnStyle}
        >
          <span>🎛️</span>
        </button>
      )}

      {/* Bottom Symmetrical Group: Project Card Logs, Project Observability & Project Settings (On ALL Tabs) */}
      <div
        style={{
          marginTop: 'auto',
          paddingTop: 8,
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8
        }}
      >
        {onOpenProjectCardLogs && (
          <button
            type="button"
            className="right-rail-icon-btn right-rail-project-logs-btn"
            data-testid="right-rail-project-logs-btn"
            onClick={onOpenProjectCardLogs}
            title={
              projectName
                ? `Project Card Logs (15m): Live stream of triggers, scrapes & AI actions for ${projectName}`
                : 'Project Card Logs (15m)'
            }
            aria-label="Open Project Card Logs"
            style={railBtnStyle}
          >
            <span>📜</span>
          </button>
        )}

        {(onOpenProjectObservability || onOpenTabObservability) && (
          <button
            type="button"
            className="right-rail-icon-btn right-rail-observability-btn"
            data-testid="right-rail-observability-btn"
            onClick={() => {
              if (onOpenProjectObservability) {
                onOpenProjectObservability()
              } else {
                onOpenTabObservability?.('security')
              }
            }}
            title={
              projectName
                ? `Project Observability & Security (Project Level): Multiplatform metrics for ${projectName}`
                : 'Project Observability & Security (Project Level)'
            }
            aria-label="Open Project Observability & Security"
            style={railBtnStyle}
          >
            <span>🛡️</span>
          </button>
        )}

        {(onOpenProjectSettings || onOpenDashboardSettings) && (
          <button
            type="button"
            className="right-rail-icon-btn right-rail-settings-btn right-rail-project-settings-btn"
            data-testid="right-rail-project-settings-btn"
            onClick={onOpenProjectSettings || onOpenDashboardSettings}
            title={
              projectName
                ? `Project Card Settings: Manage active card schedules, channels & rules for ${projectName}`
                : 'Project Card Settings'
            }
            aria-label="Open Project Card Settings"
            style={railBtnStyle}
          >
            <span>⚙️</span>
          </button>
        )}
      </div>
    </aside>
  )
}
