// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { AppSession, ProfileApps } from './model'

export function emptySlackSession(): AppSession {
  return {
    sessionStatus: 'not-signed-in',
    availableWorkspaces: [],
    pinnedWorkspaces: []
  }
}

export function emptyTeamsSession(): AppSession {
  return {
    sessionStatus: 'not-signed-in',
    availableWorkspaces: [],
    pinnedWorkspaces: []
  }
}

export function emptyWhatsAppSession(): AppSession {
  return {
    sessionStatus: 'not-signed-in',
    availableWorkspaces: [],
    pinnedWorkspaces: []
  }
}

export function emptyProfileApps(): ProfileApps {
  return {
    slack: emptySlackSession(),
    teams: emptyTeamsSession(),
    whatsapp: emptyWhatsAppSession()
  }
}
