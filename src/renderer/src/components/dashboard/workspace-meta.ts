import {
  channelIdOf,
  connectorOf,
  connectorOfSelection,
  isChannelId,
  navRowOf,
  type ConnectorChannelLists,
  type OpenGroup,
  type WorkspaceNavState
} from './workspace-nav'

/** Headings for the bodies no row owns. */
export const GROUP_META: Record<OpenGroup, { title: string; desc: string }> = {
  dash: { title: 'Dashboard', desc: 'Everything about this project at a glance.' },
  xomni: { title: 'Xomni', desc: 'Chat with this project.' },
  slack: {
    title: 'Connect channel',
    desc: 'Messages from Our Slack and the client’s Slack workspace.'
  },
  info: { title: 'Project info', desc: 'What this card has learned about the project.' },
  viz: { title: 'Visualizations', desc: 'Charts built from this project’s own numbers.' },
  settings: { title: 'Settings', desc: 'Model, key, channels and dates for this card.' }
}

export function panelMeta(
  nav: WorkspaceNavState,
  channels: ConnectorChannelLists
): { title: string; desc: string } {
  const sel = nav.selection
  if (sel && isChannelId(sel)) {
    const key = connectorOfSelection(sel)
    const connector = connectorOf(key)
    const id = channelIdOf(sel)
    const entry = channels[key ?? 'client']?.entries.find((ch) => ch.id === id)
    return {
      title: entry ? `#${entry.name}` : (connector?.label ?? 'Channels'),
      desc: 'One channel from this connector. Replies post here.'
    }
  }
  // A connector's whole-workspace row is named "All channels" in the dropdown,
  // which only reads clearly next to the connector's own label.
  if (sel && sel.startsWith('s:')) {
    const connector = connectorOf(connectorOfSelection(sel))
    if (connector) return { title: `All of ${connector.label}`, desc: connector.note }
  }
  const row = navRowOf(nav.selection)
  if (row) return { title: row.label, desc: row.desc }
  return GROUP_META[nav.openGroup]
}
