export type SplitMode = 'normal' | 'split' | 'agent'

/**
 * Whether the native Slack/Teams/WhatsApp embed must be visible for a split layout.
 * - Platform tab (not a social chat): normal = embed only, split = embed + agent, agent = agent only.
 * - Chat with socials:               normal = agent only,  split = embed + agent, agent = embed only.
 * (Mirrors PlatformSplitContainer: showEmbedOnly / showAgentOnly.)
 */
export function embedVisibleForLayout(isSocialChat: boolean, splitMode: SplitMode): boolean {
  if (splitMode === 'split') return true
  return isSocialChat ? splitMode === 'agent' : splitMode === 'normal'
}
