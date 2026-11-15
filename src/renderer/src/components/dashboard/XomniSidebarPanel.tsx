import React from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import AgentChatPanel from './AgentChatPanel'

interface XomniSidebarPanelProps {
  project: DashboardProject | null
  onClose: () => void
  onToggleSidebar?: () => void
  onOpenFull?: () => void
  onOpenControl?: (sourceId?: string) => void
}

export const XomniSidebarPanel: React.FC<XomniSidebarPanelProps> = ({
  project,
  onClose,
  onToggleSidebar,
  onOpenFull,
  onOpenControl
}) => {
  return (
    <aside
      className="sidebar xomni-sidebar-panel flex flex-col w-full h-full bg-[#16171d] overflow-hidden"
      aria-label="Xomni Agent Sidebar"
      style={{ padding: 0 }}
    >
      <div className="flex-1 w-full min-h-0 overflow-hidden relative">
        {project ? (
          <AgentChatPanel
            key={project.id}
            projectName={project.name || project.teamName || 'Project'}
            projectId={project.id}
            mode="project"
            sources={project.sources}
            onBack={onClose}
            onToggleSidebar={onToggleSidebar}
            onOpenFull={onOpenFull}
            onOpenControl={onOpenControl}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center text-gray-400">
            <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center text-2xl mb-3 text-purple-400">
              🤖
            </div>
            <h3 className="text-sm font-semibold text-gray-200 mb-1">No Project Card Selected</h3>
            <p className="text-xs text-gray-400 max-w-[200px] mb-4">
              Select or open a project card to chat with its Xomni agent.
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
