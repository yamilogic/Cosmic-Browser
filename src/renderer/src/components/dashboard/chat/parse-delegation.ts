/**
 * Parses a parent (Xomni) message into a delegation to a platform child agent.
 *
 *   @slack #channel /send : exact text
 *   @slack #channel /ai-ans [persona] : question   (child answers AND posts)
 *   @slack #channel /ask : question                (child answers in chat only)
 *
 * A message without @slack | @teams | @whatsapp is NOT a delegation: the parent answers it itself.
 */
export type DelegationAgent = 'slack' | 'teams' | 'whatsapp'
export type DelegationCommand = 'send' | 'ai-ans' | 'ask'

export interface Delegation {
  targetAgent: DelegationAgent
  channel?: string
  command: DelegationCommand
  persona: string
  /** Text after the first colon (empty when the user wrote none). */
  payload: string
}

const CHANNEL_RE =
  /#([a-zA-Z0-9_\s-]+?)(?=\s+(?:\/(?:send|ai-ans|ai-answer|ask|chat-only|chat_only|post)|\/|:|$))/i

export function parseDelegation(text: string): Delegation | null {
  const at = text.match(/@(slack|teams|whatsapp)\b/i)
  if (!at) return null
  const colon = text.indexOf(':')
  const header = colon > 0 ? text.slice(0, colon) : text
  const payload = colon > 0 ? text.slice(colon + 1).trim() : ''
  const chan = header.match(CHANNEL_RE) || header.match(/#([a-zA-Z0-9_-]+)/)
  // NB: no `\b` before a slash (there is no word boundary between a space and "/"): the old parent
  // code used `\b/ask`, never matched, and silently turned /ask into /send (it POSTED the text).
  const command: DelegationCommand = /(?:^|\s)(?:\/ai-ans|\/ai-answer|ai-ans)\b/i.test(header)
    ? 'ai-ans'
    : /(?:^|\s)(?:\/ask|\/chat-only|\/chat_only)\b/i.test(header)
      ? 'ask'
      : 'send'
  const persona = header.match(/\[([a-zA-Z0-9_-]+)\]/)?.[1]?.toLowerCase().trim() || 'professional'
  return {
    targetAgent: at[1].toLowerCase() as DelegationAgent,
    channel: chan ? chan[1].trim() : undefined,
    command,
    persona,
    payload
  }
}
