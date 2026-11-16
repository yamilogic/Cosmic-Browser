// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { DashboardAiModelsQueryPayload, DashboardAiModelsResult, DashboardAiSettingsQueryPayload, DashboardAiSettingsSavePayload, DashboardAiSettingsView, DashboardAiTestResult, DashboardAppClientConfig, DashboardCancelScrapePayload, DashboardChannelHistoryPayload, DashboardChannelHistoryResult, DashboardChatPage, DashboardChatQueryPayload, DashboardChatTokenStatus, DashboardDiscoverSourceChannelsPayload, DashboardDiscoverSourceChannelsResult, DashboardGlobalConfig, DashboardListChannelsPayload, DashboardMarkViewedPayload, DashboardPinnedOrderPayload, DashboardProjectActivity, DashboardProjectChatChunkEvent, DashboardProjectChatDoneEvent, DashboardProjectChatErrorEvent, DashboardProjectChatHistoryResult, DashboardProjectChatMessage, DashboardProjectChatPayload, DashboardProjectChatStartResult, DashboardProjectChatStatus, DashboardProjectDefaults, DashboardRunSchedulePayload, DashboardSchedulesState, DashboardScrapePayload, DashboardSendAgentMessagePayload, DashboardSendAgentMessageResult, DashboardSendMessagePayload, DashboardSendMessageResult, DashboardSnapshot, DashboardSourceSchedulePayload, DashboardSourceScheduleState, DashboardSyncProgressPayload, DashboardTeamWorkspace, DashboardTeamWorkspaceCandidate, DashboardTeamWorkspaceChannelsPayload, DashboardTeamWorkspaceConnectPayload, DashboardUpdateSchedulePayload, DashboardUpdateSourcePayload, DashboardUpdateSourceResult, DashboardViewSetPayload, InsightHistoryEntryContract, ManualTokenPayload, ProjectDeletePayload, ProjectSidebarState, ProjectUpsertPayload, RecentActivity, ScrapeRunLog, ScrapeRunQuery, SidebarState, SyncNowPayload, ValidateTokenResultPayload } from '../dashboard'
import type { AppId, SlackChannelSummary, WorkspaceMapping } from '../profiles'

export interface DashboardApi {
  getSnapshot: () => Promise<DashboardSnapshot>
  markViewed: (payload: DashboardMarkViewedPayload) => Promise<string>
  getSchedules: () => Promise<DashboardSchedulesState>
  updateSchedules: (payload: DashboardUpdateSchedulePayload) => Promise<DashboardSchedulesState>
  runSchedule: (payload: DashboardRunSchedulePayload) => Promise<DashboardSchedulesState>
  onSchedulesChanged: (callback: (state: DashboardSchedulesState) => void) => () => void
  getAppConfig: () => Promise<DashboardAppClientConfig>
  getHistory: (payload: { projectId: string }) => Promise<InsightHistoryEntryContract[]>
  getRecent: () => Promise<RecentActivity[]>
  listChannels: (payload: DashboardListChannelsPayload) => Promise<SlackChannelSummary[]>
  discoverSourceChannels: (
    payload: DashboardDiscoverSourceChannelsPayload
  ) => Promise<DashboardDiscoverSourceChannelsResult>
  updateSource: (payload: DashboardUpdateSourcePayload) => Promise<DashboardUpdateSourceResult>
  upsertProject: (payload: ProjectUpsertPayload) => Promise<DashboardSnapshot>
  deleteProject: (payload: ProjectDeletePayload) => Promise<DashboardSnapshot>
  syncNow: (payload?: SyncNowPayload) => Promise<void>
  addManualToken: (payload: ManualTokenPayload) => Promise<DashboardSnapshot>
  validateManualToken: (payload: ManualTokenPayload) => Promise<ValidateTokenResultPayload>
  setView: (payload: DashboardViewSetPayload) => Promise<void>
  setPinnedOrder: (payload: DashboardPinnedOrderPayload) => Promise<DashboardSnapshot>
  onSnapshotChanged: (callback: (snapshot: DashboardSnapshot) => void) => () => void
  onSyncProgress: (callback: (payload: DashboardSyncProgressPayload) => void) => () => void
  getSidebarState: (projectId: string) => Promise<ProjectSidebarState>
  setSidebarState: (projectId: string, state: ProjectSidebarState) => Promise<void>
  updateSidebarState: (
    projectId: string,
    sidebar: 'left' | 'right',
    patch: Partial<SidebarState>
  ) => Promise<SidebarState>
  getMessages: (payload: DashboardChatQueryPayload) => Promise<DashboardChatPage>
  sendMessage: (payload: DashboardSendMessagePayload) => Promise<DashboardSendMessageResult>
  sendAgentMessage: (
    payload: DashboardSendAgentMessagePayload
  ) => Promise<DashboardSendAgentMessageResult>
  getChatTokenStatus: (projectId: string) => Promise<DashboardChatTokenStatus>
  getProjectActivity: (projectId: string) => Promise<DashboardProjectActivity>
  projectChat: (payload: DashboardProjectChatPayload) => Promise<DashboardProjectChatStartResult>
  cancelProjectChat: (payload: {
    projectId: string
    runId?: string
    channelId?: string
    sourceId?: string
  }) => Promise<{ ok: boolean }>
  getProjectChatHistory: (
    query: string | { projectId: string; channelId?: string; sourceId?: string }
  ) => Promise<DashboardProjectChatHistoryResult>
  clearProjectChat: (
    query: string | { projectId: string; channelId?: string; sourceId?: string }
  ) => Promise<{ ok: boolean }>
  recordChatMessage: (payload: {
    projectId: string
    message: DashboardProjectChatMessage
    channelId?: string
    sourceId?: string
  }) => Promise<{ ok: boolean }>
  getProjectChatStatus: (projectId: string) => Promise<DashboardProjectChatStatus>
  onProjectChatChunk: (callback: (event: DashboardProjectChatChunkEvent) => void) => () => void
  onProjectChatDone: (callback: (event: DashboardProjectChatDoneEvent) => void) => () => void
  onProjectChatError: (callback: (event: DashboardProjectChatErrorEvent) => void) => () => void
  getAiSettings: (payload?: DashboardAiSettingsQueryPayload) => Promise<DashboardAiSettingsView>
  saveAiSettings: (payload: DashboardAiSettingsSavePayload) => Promise<DashboardAiSettingsView>
  listAiModels: (payload?: DashboardAiModelsQueryPayload) => Promise<DashboardAiModelsResult>
  testAi: (payload?: DashboardAiSettingsQueryPayload) => Promise<DashboardAiTestResult>
  getGlobalConfig: () => Promise<DashboardGlobalConfig>
  saveProjectDefaults: (
    payload: Partial<DashboardProjectDefaults>
  ) => Promise<DashboardGlobalConfig>
  onConfigChanged: (callback: (config: DashboardGlobalConfig) => void) => () => void
  getTeamWorkspace: () => Promise<DashboardTeamWorkspace>
  listTeamWorkspaceCandidates: () => Promise<DashboardTeamWorkspaceCandidate[]>
  connectTeamWorkspace: (
    payload: DashboardTeamWorkspaceConnectPayload
  ) => Promise<DashboardTeamWorkspace>
  setTeamWorkspaceChannels: (
    payload: DashboardTeamWorkspaceChannelsPayload
  ) => Promise<DashboardTeamWorkspace>
  clearTeamWorkspace: () => Promise<DashboardTeamWorkspace>
  listWorkspaceMappings: () => Promise<WorkspaceMapping[]>
  getWorkspaceMapping: (workspaceId: string) => Promise<string[] | null>
  saveWorkspaceMapping: (payload: {
    workspaceId: string
    projectIds: string[]
  }) => Promise<void>
  deleteWorkspaceMapping: (workspaceId: string) => Promise<boolean>
  getProjects: () => Promise<{ id: string; name: string; clientName: string; teamId: string; profileId: string }[]>
  checkCardAuth: (payload: { projectId: string; appId?: AppId }) => Promise<boolean>
  syncSource: (payload: DashboardScrapePayload) => Promise<{
    runId: string
    channelsRead: number
    newMessages: number
    status: 'success' | 'partial' | 'error' | 'stopped'
    error?: string
  }>
  cancelScrape: (payload: DashboardCancelScrapePayload) => Promise<{ ok: boolean; cancelled: number }>
  setSourceSchedule: (payload: DashboardSourceSchedulePayload) => Promise<DashboardSourceScheduleState>
  getRunLogs: (payload: ScrapeRunQuery & { projectId: string }) => Promise<ScrapeRunLog[]>
  getScrapeRuns: (payload: ScrapeRunQuery) => Promise<ScrapeRunLog[]>
  getChannelHistory: (
    payload: DashboardChannelHistoryPayload
  ) => Promise<DashboardChannelHistoryResult[]>
  uploadDocument: (payload: {
    projectId: string
    name: string
    mimeType: string
    dataBase64: string
  }) => Promise<{ ok: boolean; document?: import('../../dashboard-contract').ProjectDocument; error?: string }>
  listDocuments: (payload: {
    projectId: string
  }) => Promise<import('../../dashboard-contract').ProjectDocument[]>
  deleteDocument: (payload: {
    projectId: string
    documentId: string
  }) => Promise<{ ok: boolean; error?: string }>
  startWatchLive: (payload: {
    projectId: string
    bounds: { x: number; y: number; width: number; height: number }
  }) => Promise<{ ok: boolean; error?: string }>
  stopWatchLive: () => Promise<void>
  onScrapeEvent: (
    callback: (event: {
      type:
        | 'navigate'
        | 'scroll'
        | 'highlight'
        | 'status'
        | 'read'
        | 'queued'
        | 'run_started'
        | 'run_finished'
        | 'run_failed'
        | 'run_cancelled'
        | 'paused'
        | 'waiting_for_user'
        | 'challenge'
      runId?: string
      projectId?: string
      sourceId?: string
      workspaceName?: string
      channelName?: string
      scrollIndex?: number
      maxScroll?: number
      messageCount?: number
      queueLength?: number
      bounds?: { x: number; y: number; width: number; height: number }
      text?: string
    }) => void
  ) => () => void
}
