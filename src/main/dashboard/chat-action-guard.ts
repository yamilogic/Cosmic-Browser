import type { AgentAction } from './agent-action-engine'

/** Actions that POST to an external platform. */
const POSTING_ACTIONS: ReadonlySet<AgentAction['type']> = new Set(['send_slack', 'generate_ai_reply'])

export const PARENT_POSTING_GUIDANCE =
  'I did not post anything. The parent agent never posts directly. To send through a platform agent, delegate to it explicitly:\n\n' +
  '- `@slack #channel /send : your exact text`\n' +
  '- `@slack #channel /ai-ans [professional] : your question` (the agent answers and posts it)\n' +
  '- `@slack #channel /ask : your question` (answers here in chat only, posts nothing)\n\n' +
  'The same works with `@teams` and `@whatsapp`.'

/**
 * Parent scope = the Xomni supervisor chat (no channel and no source). A plain message there must be
 * answered by the parent only: it may read, scrape or schedule, but never post. Returns guidance text
 * when the action must be blocked, otherwise null. Child (channel/source scoped) chats are untouched.
 */
export function parentPostingGuard(
  action: Pick<AgentAction, 'type'> | null | undefined,
  channelId: string | undefined,
  sourceId: string | undefined
): string | null {
  if (!action || channelId || sourceId) return null
  return POSTING_ACTIONS.has(action.type) ? PARENT_POSTING_GUIDANCE : null
}

export interface LlmProviderLike {
  streamChat(
    messages: Array<{ role: 'system' | 'user'; content: string }>,
    options: { signal?: AbortSignal; temperature?: number }
  ): AsyncIterable<string>
}

/** One-shot text generation used by agent actions such as /ai-ans. */
export function makeLlmGenerate(
  provider: LlmProviderLike,
  signal: AbortSignal
): (prompt: string, systemPrompt?: string) => Promise<string> {
  return async (prompt, systemPrompt) => {
    const messages: Array<{ role: 'system' | 'user'; content: string }> = [
      ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
      { role: 'user' as const, content: prompt }
    ]
    let full = ''
    for await (const chunk of provider.streamChat(messages, { signal, temperature: 0.3 })) full += chunk
    return full.trim()
  }
}
