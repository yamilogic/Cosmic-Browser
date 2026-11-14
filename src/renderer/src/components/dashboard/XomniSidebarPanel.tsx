import React from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import AgentChatPanel from './AgentChatPanel'
import { SidebarPanelIcon } from '../SidebarPanelIcon'

interface XomniSidebarPanelProps {
  project: DashboardProject | null
  onClose: () => void
  onToggleSidebar?: () => void
  onOpenFull?: () => void
}

export const XomniSidebarPanel: React.FC<XomniSidebarPanelProps> = ({
  project,
  onClose,
  onToggleSidebar,
  onOpenFull
}) => {
  return (
    <aside className="sidebar xomni-sidebar-panel flex flex-col w-full h-full bg-[#0d0f14] overflow-hidden" aria-label="Xomni Agent Sidebar">
      {/* Top Header */}
      <div className="xomni-sidebar-header flex items-center justify-between px-3 py-2.5 border-b border-[#1f2430] bg-[#12151d]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            className="btn ghost icon-btn text-xs text-gray-400 hover:text-white p-1 rounded hover:bg-white/5"
            onClick={onClose}
            title="Switch back to Projects & Profiles list"
            aria-label="Back to projects"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm">🤖</span>
              <span className="text-xs font-bold text-gray-200 tracking-wide">Xomni Agent</span>
            </div>
            {project && (
              <span className="text-[11px] text-purple-400 truncate max-w-[140px] font-medium" title={project.name || project.teamName || ''}>
                {project.name || project.teamName || 'Project Card'}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {onOpenFull && project && (
            <button
              type="button"
              className="btn ghost icon-btn text-gray-400 hover:text-white p-1 rounded hover:bg-white/5"
              onClick={onOpenFull}
              title="Open full page chat"
              aria-label="Open full page"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
              </svg>
            </button>
          )}
          {onToggleSidebar && (
            <button
              type="button"
              className="btn ghost icon-btn text-gray-400 hover:text-white p-1 rounded hover:bg-white/5"
              onClick={onToggleSidebar}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <SidebarPanelIcon collapsed={false} />
            </button>
          )}
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 w-full min-h-0 overflow-hidden relative">
        {project ? (
          <AgentChatPanel
            key={project.id}
            projectName={project.name || project.teamName || 'Project'}
            projectId={project.id}
            mode="project"
            sources={project.sources}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center text-gray-400">
            <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center text-2xl mb-3 text-purple-400">
              🤖
            </div>
            <h3 className="text-sm font-semibold text-gray-200 mb-1">No Project Card Selected</h3>
            <p className="text-xs text-gray-400 max-w-[200px] mb-4">
              Select or open a project card to talk directly with its autonomous agent.
            </p>
            <button
              type="button"
              className="btn primary text-xs px-3 py-1.5 rounded-md bg-purple-600 hover:bg-purple-500 text-white font-medium"
              onClick={onClose}
            >
              Browse Projects
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
export default XomniSidebarPanel
