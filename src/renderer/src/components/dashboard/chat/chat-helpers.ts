import type {
  DashboardProjectChatErrorCode,
  DashboardProjectChatSourceRef,
  DashboardProjectChatStatus
} from '../../../../../shared/dashboard-contract'

export function cleanChannel(name: string): string {
  return name.trim().replace(/^[#@]+/, '').replace(/_/g, ' ').toLowerCase()
}

export function formatChannelDisplayName(
  channelOrName: string | { name: string; isDm?: boolean; kind?: string }
): { symbol: string; cleanName: string; fullName: string; isDm: boolean } {
  const rawName = typeof channelOrName === 'string' ? channelOrName : channelOrName.name
  const isDm =
    typeof channelOrName === 'string'
      ? rawName.startsWith('@') || rawName.toLowerCase().includes('you')
      : Boolean(
          channelOrName.isDm ||
            channelOrName.kind === 'dm' ||
            rawName.startsWith('@') ||
            rawName.toLowerCase().includes('you')
        )
  let cleanName = rawName
    .replace(/^[#@]+/, '')
    .replace(/\s*\(?you\)?$/i, '')
    .trim()
  if (!cleanName) cleanName = 'channel'
  const symbol = isDm ? '@' : '#'
  return {
    symbol,
    cleanName,
    fullName: `${symbol}${cleanName}`,
    isDm
  }
}

export function parseActionCard(content: string): {
  cleanContent: string
  card: { type: string; ok: boolean; data?: any } | null
  rawAction?: { action: string; [key: string]: any } | null
} {
  let card: { type: string; ok: boolean; data?: any } | null = null
  let rawAction: { action: string; [key: string]: any } | null = null

  // 1. Match <!-- ACTION_CARD: ... --> or <!-- ACTIONCARD: ... -->
  const cardMatch = content.match(/<!--\s*ACTION_?CARD:\s*([\s\S]*?)\s*-->/i)
  if (cardMatch) {
    try {
      card = JSON.parse(cardMatch[1])
    } catch {
      card = null
    }
  }

  // Strip all ACTION_CARD comments
  let cleanContent = content.replace(/<!--\s*ACTION_?CARD:\s*[\s\S]*?\s*-->/gi, '').trim()

  // 2. Detect raw action JSON: {"action": "send_slack", ...} or ```action ... ``` or ```json {"action": ...}
  const actionJsonMatch =
    cleanContent.match(/```(?:action|json)?\s*(\{\s*"action"[\s\S]*?\})\s*```/i) ||
    cleanContent.match(/(\{\s*"action"\s*:\s*"[^"]+"[\s\S]*?\})/)

  if (actionJsonMatch) {
    try {
      rawAction = JSON.parse(actionJsonMatch[1])
      // Remove raw JSON from clean content so it does not clutter the bubble
      cleanContent = cleanContent.replace(actionJsonMatch[0], '').trim()
    } catch {
      rawAction = null
    }
  }

  return { cleanContent, card, rawAction }
}

export function formatShortModelName(model: string): string {
  if (!model) return 'AI'
  const trimmed = model.trim()
  const lower = trimmed.toLowerCase()

  // High-profile model families
  if (lower.includes('nemotron')) {
    const vMatch = lower.match(/nemotron-?([0-9.]+)?/)
    return vMatch && vMatch[1] ? `Nemotron ${vMatch[1]}` : 'Nemotron'
  }
  if (lower.includes('claude')) {
    const vMatch = lower.match(/claude-?([0-9]+(?:[-.][0-9]+)*)?(?:-([a-z]+))?/)
    const ver = vMatch?.[1] ? vMatch[1].replace(/-/g, '.') : ''
    const sub = vMatch?.[2] ? ` ${vMatch[2].charAt(0).toUpperCase() + vMatch[2].slice(1)}` : ''
    return `Claude ${ver}${sub}`.trim()
  }
  if (lower.includes('gpt-4o-mini')) return 'GPT-4o Mini'
  if (lower.includes('gpt-4o')) return 'GPT-4o'
  if (lower.includes('gpt-4')) return 'GPT-4'
  if (lower.includes('gemini-1.5-pro')) return 'Gemini 1.5 Pro'
  if (lower.includes('gemini-1.5-flash')) return 'Gemini Flash'
  if (lower.includes('gemini-2.0')) return 'Gemini 2.0'
  if (lower.includes('llama-3')) return 'Llama 3'

  // Generic fallback: strip provider prefixes (nvidia/, openai/, etc.) and long trailing hashes
  const base = trimmed.split('/').pop() || trimmed
  const cleaned = base
    .replace(/-(?:super-vl|instruct|chat|latest|preview).*$/i, '')
    .replace(/-(?:\d{8}|\d+b.*)$/i, '')
  if (cleaned.length > 14) {
    return cleaned.slice(0, 13) + '…'
  }
  return cleaned || base
}

export function isSlashCommandOrExplicitDispatch(text: string): boolean {
  const t = text.trim()
  return (
    /^\/(?:send|ai-ans|ai-answer|ask|chat-only|chat_only|help|help-slack|help-whatsapp|help-teams|scrape|status|clear)\b/i.test(t) ||
    /(?:^|\s)@\S+.*?:/.test(t) ||
    /(?:^|\s)#\S+.*?:/.test(t)
  )
}

/**
 * Extracts plain text from a "/send : text" or "/send text" input when typed inside an active channel,
 * ensuring default channel send behavior without requiring explicit channel tagging.
 */
export function extractDirectSendText(text: string): string | null {
  const t = text.trim()
  if (/^\/send\s*:\s*([\s\S]+)$/i.test(t)) {
    const m = t.match(/^\/send\s*:\s*([\s\S]+)$/i)
    return m ? m[1].trim() : null
  }
  if (/^\/send\s+([^@#:][\s\S]*)$/i.test(t)) {
    const m = t.match(/^\/send\s+([^@#:][\s\S]*)$/i)
    return m ? m[1].trim() : null
  }
  return null
}

/**
 * Text a channel-scoped CHILD chat posts to its channel, or null when the input is a command for the
 * agent engine. No `@slack #channel` prefix is needed in a child chat, and `@` / `#` inside plain
 * text stay plain text; a command with a header ("@AgentWork #chan /send : x", "/ask : q") is not
 * auto-posted (that would send the header line itself).
 */
export function childDirectSendText(text: string): string | null {
  const t = text.trim()
  if (/^\/(?:ask|chat-only|chat_only|ai-ans|ai-answer|help|help-slack|help-whatsapp|help-teams|status)\b/i.test(t)) return null
  const direct = extractDirectSendText(t)
  if (direct !== null) return direct.trim() || null
  if (/(?:^|\s)\/(?:send|ai-ans|ai-answer|ask|chat-only|chat_only|post)\b/i.test(t)) return null
  return t && !t.startsWith('/') ? t : null
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function timeLabel(iso: string): string {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return ''
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export function sourceLabel(source: DashboardProjectChatSourceRef['source'], platform?: string): string {
  const p = platform === 'whatsapp' ? 'WhatsApp' : platform === 'teams' ? 'Teams' : 'Slack'
  return source === 'ours' ? `Our ${p}` : `Client ${p}`
}

export function modelSourceLabel(source: DashboardProjectChatStatus['modelSource']): string {
  if (source === 'project') return 'Custom'
  if (source === 'global') return 'Global'
  return 'Default'
}

export function retryableCode(code: DashboardProjectChatErrorCode): boolean {
  return (
    code === 'RATE_LIMITED' || code === 'NETWORK' || code === 'INTERNAL' || code === 'CANCELLED'
  )
}

export function dropOptimisticUser<T extends { role: string; content: string }>(
  messages: T[],
  text: string
): T[] {
  const last = messages.at(-1)
  return last && last.role === 'user' && last.content === text ? messages.slice(0, -1) : messages
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const copied = document.execCommand('copy')
      document.body.removeChild(area)
      return copied
    } catch {
      return false
    }
  }
}
