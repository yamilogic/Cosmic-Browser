// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { SlackChannelSummary, SlackMessageSummary, SlackWorkspaceLink } from '../profiles'

export interface SlackApi {
  connectWorkspace: (profileId: string) => Promise<SlackWorkspaceLink>
  listWorkspaces: (profileId: string) => Promise<SlackWorkspaceLink[]>
  listChannels: (profileId: string, teamId: string) => Promise<SlackChannelSummary[]>
  listHistory: (
    profileId: string,
    teamId: string,
    channelId: string,
    limit?: number
  ) => Promise<SlackMessageSummary[]>
}
