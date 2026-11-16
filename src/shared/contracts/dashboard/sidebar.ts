// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
export interface SidebarState {
  collapsed: boolean
  width: number
  openSection: number | null
}

export interface ProjectSidebarState {
  left: SidebarState
  right: SidebarState
}

export interface DashboardSidebarGetPayload {
  projectId: string
}

export interface DashboardSidebarSetPayload {
  projectId: string
  state: ProjectSidebarState
}

export interface DashboardSidebarUpdatePayload {
  projectId: string
  sidebar: 'left' | 'right'
  patch: Partial<SidebarState>
}
