import type { DashboardProject, ProjectSource } from '../../../shared/dashboard-contract'

export type ControlPlatform = 'slack' | 'teams' | 'whatsapp'

const LABELS: Record<ControlPlatform, string> = {
  slack: 'Slack Control',
  teams: 'Teams Control',
  whatsapp: 'WhatsApp Control'
}

/** Which platform a card tab id belongs to (`c:` prefixed ids are the sidebar/workspace-nav ids). */
export function platformOfTab(tab: string | null | undefined): ControlPlatform | null {
  if (tab === 'slack') return 'slack'
  if (tab === 'teams' || tab === 'c:teams') return 'teams'
  if (tab === 'whatsapp' || tab === 'c:whatsapp') return 'whatsapp'
  return null
}

/**
 * The right-rail "<Platform> Control" button (channel matrix, engine mode, schedule, logs):
 * shown for a card's Slack/Teams/WhatsApp tab whenever a project is selected.
 */
export function platformControlFor(input: {
  topbarMode: string
  hasProject: boolean
  basicActiveTab: string | null | undefined
}): { platform: ControlPlatform; label: string } | null {
  if (input.topbarMode !== 'card' || !input.hasProject) return null
  const platform = platformOfTab(input.basicActiveTab)
  return platform ? { platform, label: LABELS[platform] } : null
}

/**
 * The control modal needs a project even when the company filter hides the "active" card:
 * use the card the rail is describing (resolved) so the button always opens something.
 */
export function pickControlProject(
  active: DashboardProject | null,
  resolved: DashboardProject | null
): DashboardProject | null {
  return active ?? resolved
}

/**
 * Is the top-bar split button (platform embed + agent chat) usable? In card mode: whenever a card is
 * shown (the one the rail describes, even if the company filter hides the "active" card). In browser
 * mode: only when a secondary split target exists.
 */
export function splitAvailableFor(topbarMode: string, hasCardProject: boolean, hasSplitSecondary: boolean): boolean {
  return topbarMode === 'card' ? hasCardProject : hasSplitSecondary
}

/**
 * The source a Control button should open: the EXACT source it was clicked for (by id), otherwise
 * the first enabled source of the platform. Several call sites used to ignore the id and open the
 * first source of the platform, so write access could be granted on one source and checked on another.
 */
export function resolveControlSource(
  sources: ProjectSource[] | undefined,
  sourceId: string | undefined,
  platform: string
): ProjectSource | null {
  const list = sources ?? []
  const byId = sourceId ? list.find((s) => s.id === sourceId) : undefined
  if (byId) return byId
  return list.find((s) => (s.platform || '').toLowerCase() === platform && s.enabled !== false) ?? null
}
