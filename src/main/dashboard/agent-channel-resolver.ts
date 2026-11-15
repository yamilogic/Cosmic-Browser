import type {
  DashboardProject,
  ProjectSource,
  ProjectSourceChannel
} from '../../shared/dashboard-contract'
import {
  detectMessageIsTaskRelated,
  detectMessageNeedsReply
} from './ai-personas'

export function normalizePlatformName(name?: string): string | undefined {
  if (!name) return undefined
  const l = name.toLowerCase().trim()
  if (l === 'slack') return 'slack'
  if (l === 'teams' || l === 'msteams' || l === 'microsoftteams') return 'teams'
  if (l === 'whatsapp' || l === 'whatsappweb' || l === 'wa') return 'whatsapp'
  return undefined
}

/**
 * Normalizes channel queries (e.g. "#general", "@Ankita Manna", "newtestinggroup")
 * for case-insensitive matching.
 */
export function cleanChannel(name: string): string {
  return name.trim().replace(/^[#@]+/, '').replace(/_/g, ' ').toLowerCase()
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const d: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) d[i][0] = i
  for (let j = 0; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
    }
  }
  return d[m][n]
}

/**
 * Fuzzy score between query and channel name (0 to 1).
 */
export function channelScore(query: string, candidate: string): number {
  const q = cleanChannel(query)
  const c = cleanChannel(candidate)
  if (!q || !c) return 0
  if (q === c) return 1.0
  if (c.includes(q) || q.includes(c)) return 0.85

  // First name / word match (e.g. "ankita" matches "Ankita Manna", "utkarsh" matches "Utkarsh Barnwal")
  const qWords = q.split(/\s+/)
  const cWords = c.split(/\s+/)
  if (qWords.some((w) => w.length > 2 && cWords.includes(w))) return 0.85

  const maxLen = Math.max(q.length, c.length)
  if (maxLen === 0) return 1.0
  const dist = levenshteinDistance(q, c)
  const similarity = 1 - dist / maxLen
  return similarity >= 0.7 ? similarity : 0
}

/**
 * Finds a matching channel from the project's sources or monitors by name or ID.
 */
export function resolveProjectChannel(
  project: DashboardProject,
  target: string
): { channel: ProjectSourceChannel; source?: ProjectSource } | null {
  const query = cleanChannel(target)
  if (!query) return null

  let bestMatch: { channel: ProjectSourceChannel; source?: ProjectSource } | null = null
  let bestScore = 0

  for (const src of project.sources ?? []) {
    for (const ch of src.channels ?? []) {
      const scoreName = channelScore(query, ch.name)
      const scoreId = channelScore(query, ch.id)
      const score = Math.max(scoreName, scoreId)
      if (score > bestScore) {
        bestScore = score
        bestMatch = { channel: ch, source: src }
      }
    }
  }

  if (bestScore >= 0.75 && bestMatch) {
    return bestMatch
  }

  // Fallback: check monitors if source channel list didn't match
  for (const m of project.monitors ?? []) {
    const scoreName = channelScore(query, m.channelName)
    const scoreId = channelScore(query, m.channelId)
    const score = Math.max(scoreName, scoreId)
    if (score > bestScore) {
      bestScore = score
      const src = (project.sources ?? []).find((s) => s.workspaceId === project.teamId) || project.sources?.[0]
      const srcChannel = src?.channels?.find(
        (c) => c.id === m.channelId || cleanChannel(c.name) === cleanChannel(m.channelName)
      )
      bestMatch = {
        channel: {
          id: m.channelId,
          name: m.channelName,
          enabled: true,
          agentRead: srcChannel?.agentRead ?? true,
          agentWrite: srcChannel?.agentWrite ?? true
        },
        source: src
      }
    }
  }

  return bestScore >= 0.75 ? bestMatch : null
}

/**
 * Formats a concise summary of current channel and DM permissions to inject
 * into the LLM context so the agent knows who is authorized for Read, Write, and Auto-Reply.
 */
export function formatChannelPermissionsContext(project: DashboardProject): string {
  const writeAuthorized: string[] = []
  const readMonitored: string[] = []
  const autoReplyList: string[] = []

  for (const src of project.sources ?? []) {
    for (const ch of src.channels ?? []) {
      const name = ch.name.startsWith('@') ? ch.name : `#${ch.name}`
      if (ch.agentWrite) writeAuthorized.push(name)
      if (ch.enabled !== false || ch.agentRead) readMonitored.push(name)
      if (ch.autoReply) autoReplyList.push(name)
    }
  }

  return [
    `- Write Authorized: ${writeAuthorized.length > 0 ? writeAuthorized.join(', ') : 'None yet (Enable Agent Write in Workspace Control)'}`,
    `- Read Monitored: ${readMonitored.length > 0 ? readMonitored.join(', ') : 'None yet'}`,
    `- Real-Time Auto-Reply: ${autoReplyList.length > 0 ? autoReplyList.join(', ') : 'None enabled'}`
  ].join('\n')
}

/**
 * Helper to check whether an incoming message qualifies for Real-Time Auto-Reply.
 */
export function shouldAutoReplyToMessage(
  project: DashboardProject,
  msg: { text: string; userId?: string; userName?: string; isMine?: boolean },
  channelId: string,
  selfNames: string[] = ['Ashutosh', 'You', 'me']
): {
  shouldReply: boolean
  reason?: 'dm' | 'mention' | 'all' | 'needs_reply' | 'task_only' | 'draft_only'
  channel?: ProjectSourceChannel
  source?: ProjectSource
} {
  if (msg.isMine) return { shouldReply: false }

  const text = msg.text || ''
  const textLower = text.toLowerCase()
  // Anti-loop guard: never reply to our own automated reply template
  if (
    (textLower.includes('thanks for reaching out') && textLower.includes('reviewing this')) ||
    textLower.includes('thanks for mentioning me')
  ) {
    return { shouldReply: false }
  }

  for (const src of project.sources ?? []) {
    for (const ch of src.channels ?? []) {
      if (ch.id === channelId || cleanChannel(ch.name) === cleanChannel(channelId)) {
        const policy = ch.autoReplyPolicy || (ch.autoReply ? 'mention_dm' : 'disabled')
        if (policy === 'disabled') return { shouldReply: false }

        const isDm = Boolean(
          ch.isDm ||
            ch.kind === 'dm' ||
            ch.name.startsWith('@') ||
            ch.name.startsWith('#@') ||
            ch.name.toLowerCase().includes('you')
        )
        const isMentioned = selfNames.some((name) => textLower.includes(name.toLowerCase()))

        // 1. Reply to All: reply unconditionally to any inbound message
        if (policy === 'all') {
          return { shouldReply: true, reason: 'all', channel: ch, source: src }
        }

        // 2. Smart Needs-Reply: evaluate if incoming message asks question or requires action
        if (policy === 'needs_reply') {
          if (detectMessageNeedsReply(text)) {
            return { shouldReply: true, reason: 'needs_reply', channel: ch, source: src }
          }
          return { shouldReply: false }
        }

        // 3. Task & Project Only: evaluate if message is related to deliverables, blockers, bugs
        if (policy === 'task_only') {
          if (detectMessageIsTaskRelated(text)) {
            return { shouldReply: true, reason: 'task_only', channel: ch, source: src }
          }
          return { shouldReply: false }
        }

        // 4. Mention & DM Only: only reply in DMs or direct mentions
        if (policy === 'mention_dm') {
          if (isDm) {
            return { shouldReply: true, reason: 'dm', channel: ch, source: src }
          }
          if (isMentioned) {
            return { shouldReply: true, reason: 'mention', channel: ch, source: src }
          }
          return { shouldReply: false }
        }

        // 5. Draft Only Mode: prepare draft instead of posting
        if (policy === 'draft_only') {
          return { shouldReply: true, reason: 'draft_only', channel: ch, source: src }
        }
      }
    }
  }

  return { shouldReply: false }
}
