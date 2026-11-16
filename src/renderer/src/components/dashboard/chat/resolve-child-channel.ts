import type { ProjectSource, ProjectSourceChannel } from '../../../../../shared/dashboard-contract'
import { cleanChannel } from './chat-helpers'

export interface ChannelTarget {
  source?: ProjectSource
  channel?: ProjectSourceChannel
  /** Why no target was found (shown to the user). Never "guess the first channel". */
  error?: string
}

/**
 * THE one channel resolver for parent->child delegation (it used to exist twice with different
 * behaviour). Order: the explicit channel the user named; else the channel the child chat is scoped
 * to; else an error. It never falls back to `channels[0]`.
 */
export function resolveChildChannel(
  sources: ProjectSource[] | undefined,
  platform: string,
  channelRef?: string,
  scope?: { activeChannelId?: string | null; preferSourceId?: string }
): ChannelTarget {
  const wanted = platform.toLowerCase()
  const candidates = (sources ?? [])
    .filter((s) => s.platform.toLowerCase() === wanted && s.enabled !== false)
    .sort((a, b) => Number(b.id === scope?.preferSourceId) - Number(a.id === scope?.preferSourceId))
  if (candidates.length === 0) {
    return { error: `No ${platform} account is connected to this card. Add one in Workspace settings.` }
  }

  const find = (match: (c: ProjectSourceChannel) => boolean): ChannelTarget | null => {
    for (const source of candidates) {
      const channel = (source.channels ?? []).find(match)
      if (channel) return { source, channel }
    }
    return null
  }

  if (channelRef) {
    const clean = cleanChannel(channelRef)
    const hit = find((c) => c.id === channelRef || cleanChannel(c.name) === clean)
    if (hit) return hit
    const names = candidates.flatMap((s) => (s.channels ?? []).map((c) => `#${c.name}`)).slice(0, 12)
    return {
      source: candidates[0],
      error: `I could not find #${clean} in your ${platform} channels.${names.length ? ` Available: ${names.join(', ')}.` : ''}`
    }
  }

  if (scope?.activeChannelId) {
    const hit = find((c) => c.id === scope.activeChannelId)
    if (hit) return hit
  }
  return {
    source: candidates[0],
    error: `Tell me which channel: @${wanted} #channel /send : your text`
  }
}
