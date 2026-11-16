// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { UnreadCountsMap } from './channels'
import type { AppId, CurrentWorkspaceInfo, Profile, ProfileSessionStatusPayload, ViewportBounds, WorkspaceThemePayload } from '../profiles'

export interface ProfilesApi {
  list: () => Promise<Profile[]>
  create: (displayName: string, companyId?: string) => Promise<Profile>
  delete: (profileId: string, deleteCards?: boolean) => Promise<void>
  deleteUnsignedDuplicates: () => Promise<Profile[]>
  clearStuckAuth: () => Promise<Profile[]>
  cancelAuthBusy: (profileId?: string) => Promise<Profile[]>
  clearAll: () => Promise<Profile[]>
  setCustomName: (profileId: string, customName: string | null) => Promise<Profile>
  setMuted: (profileId: string, muted: boolean) => Promise<Profile>
  reorder: (orderedIds: string[]) => Promise<Profile[]>
  exportMetadata: () => Promise<Profile[]>
  importMetadata: (profiles: Profile[]) => Promise<Profile[]>
  activate: (profileId: string, bounds: ViewportBounds) => Promise<void>
  activateApp: (profileId: string, appId: AppId, bounds: ViewportBounds) => Promise<void>
  activateSplit: (
    primary: { profileId: string; appId: AppId; bounds: ViewportBounds },
    secondary: { profileId: string; appId: AppId; bounds: ViewportBounds }
  ) => Promise<void>
  clearSplit: () => Promise<void>
  addCustomLink: (profileId: string, link: { name: string; url: string }) => Promise<Profile>
  updateCustomLink: (
    profileId: string,
    linkId: string,
    patch: { name?: string; url?: string }
  ) => Promise<Profile>
  removeCustomLink: (profileId: string, linkId: string) => Promise<Profile>
  reorderCustomLinks: (profileId: string, orderedIds: string[]) => Promise<Profile>
  listCustomLinks: (profileId: string) => Promise<import('../../types').CustomLink[]>
  setHiddenInSidebar: (profileId: string, hidden: boolean) => Promise<Profile>
  setAccountScope: (profileId: string, scope: import('../../types').ProfileScope) => Promise<Profile>
  setLinkHiddenInSidebar: (profileId: string, linkId: string, hidden: boolean) => Promise<Profile>
  activateCustomLink: (
    profileId: string,
    linkId: string,
    url: string,
    bounds: ViewportBounds
  ) => Promise<void>
  reloadCustomLink: (profileId: string, linkId: string) => Promise<void>
  destroyCustomLink: (profileId: string, linkId: string) => Promise<void>
  navigateCustomLink: (
    profileId: string,
    linkId: string,
    direction: 'back' | 'forward'
  ) => Promise<void>
  updateBounds: (bounds: ViewportBounds) => Promise<void>
  setEmbedVisible: (visible: boolean) => Promise<void>
  activateCardSlackEmbed: (payload: { projectId?: string; profileId: string; teamId?: string; appId?: AppId; bounds: ViewportBounds }) => Promise<void>
  activateCardWebEmbed: (payload: {
    projectId?: string
    profileId: string
    linkId: string
    url: string
    bounds: ViewportBounds
  }) => Promise<void>
  reloadCardEmbed: () => Promise<void>
  startCardAppLogin: (payload: { projectId: string; profileId: string; appId: AppId; bounds?: ViewportBounds }) => Promise<Profile>
  updateCardSlackEmbedBounds: (bounds: ViewportBounds) => Promise<void>
  clearCardSlackEmbed: (targetKey?: string) => Promise<void>
  startGoogleAuth: (profileId: string, bounds?: ViewportBounds) => Promise<Profile>
  startAppLogin: (profileId: string, appId: AppId, bounds?: ViewportBounds) => Promise<Profile>
  startFirstLogin: (profileId: string, bounds?: ViewportBounds) => Promise<Profile>
  confirmChromeEmbed: () => Promise<boolean>
  cancelChromeEmbed: () => Promise<boolean>
  syncChromeEmbedBounds: (bounds: ViewportBounds) => Promise<void>
  syncWorkspaces: (profileId: string, appId: AppId, bounds: ViewportBounds) => Promise<Profile>
  pinFromAvailable: (profileId: string, appId: AppId, teamId: string) => Promise<Profile>
  unpinWorkspace: (profileId: string, appId: AppId, teamId: string) => Promise<Profile>
  getCurrentWorkspace: (profileId: string, appId: AppId) => Promise<CurrentWorkspaceInfo | null>
  openWorkspace: (
    profileId: string,
    appId: AppId,
    teamId: string,
    bounds: ViewportBounds
  ) => Promise<void>
  onSessionStatusChanged: (callback: (payload: ProfileSessionStatusPayload) => void) => () => void
  onProfileUpdated: (callback: (profile: Profile) => void) => () => void
  onAuthProgress: (callback: (message: string) => void) => () => void
  onWorkspaceThemeChanged: (callback: (payload: WorkspaceThemePayload) => void) => () => void
  onUnreadCountsChanged: (callback: (counts: UnreadCountsMap) => void) => () => void
  onDeepLink: (
    callback: (payload: { profileId: string; appId?: AppId; teamId?: string }) => void
  ) => () => void
}
