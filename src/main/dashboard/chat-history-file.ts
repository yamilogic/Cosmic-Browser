import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type {
  DashboardProjectChatMessage,
  DashboardProjectChatSourceRef
} from '../../shared/dashboard-contract'

export const MAX_HISTORY = 200

function isSourceRef(value: unknown): value is DashboardProjectChatSourceRef {
  if (!value || typeof value !== 'object') return false
  const row = value as Record<string, unknown>
  return (
    (row.source === 'client' || row.source === 'ours') &&
    typeof row.channelId === 'string' &&
    typeof row.channelName === 'string' &&
    typeof row.ts === 'string'
  )
}

/** A2A cards are status records: the same kind + taskId replaces the earlier card instead of duplicating. */
function a2aCardKey(m: DashboardProjectChatMessage): string | null {
  const card = (m.a2aTask && ['task', m.a2aTask]) || (m.a2aReceived && ['received', m.a2aReceived]) || (m.a2aResult && ['result', m.a2aResult])
  const id = card && (card[1] as { taskId?: string }).taskId
  return card && id ? `${card[0]}:${id}` : null
}

function normalizeMessage(value: unknown): DashboardProjectChatMessage | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (row.role !== 'user' && row.role !== 'assistant') return null
  if (typeof row.content !== 'string') return null
  const message: DashboardProjectChatMessage = {
    role: row.role,
    content: row.content,
    atIso: typeof row.atIso === 'string' ? row.atIso : new Date(0).toISOString()
  }
  if (Array.isArray(row.sources)) {
    message.sources = row.sources.filter(isSourceRef)
  }
  if (row.stopped === true) message.stopped = true
  if (row.failed === true) message.failed = true
  if (typeof row.error === 'string') message.error = row.error
  if (row.a2aTask) message.a2aTask = row.a2aTask
  if (row.a2aReceived) message.a2aReceived = row.a2aReceived
  if (row.a2aResult) message.a2aResult = row.a2aResult
  return message
}

/**
 * Reads and writes ONE chat history JSON file. Writes are serialized per file (a load -> change ->
 * save must not interleave, or concurrent A2A cards overwrite each other), and an A2A card with the
 * same kind + taskId REPLACES the earlier one so a status update never duplicates.
 */
export class ChatHistoryFiles {
  private readonly queues = new Map<string, Promise<void>>()

  /** The file exactly as stored, or null when it does not exist / cannot be read. */
  async read(path: string): Promise<DashboardProjectChatMessage[] | null> {
    let raw: string
    try {
      raw = await readFile(path, 'utf8')
    } catch {
      return null
    }
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map(normalizeMessage)
      .filter((message): message is DashboardProjectChatMessage => message !== null)
      .slice(-MAX_HISTORY)
  }

  async write(path: string, messages: DashboardProjectChatMessage[]): Promise<void> {
    await mkdir(dirname(path), { recursive: true })
    const tmp = `${path}.tmp`
    await writeFile(tmp, JSON.stringify(messages.slice(-MAX_HISTORY)), 'utf8')
    await rename(tmp, path)
  }

  /** Append (or replace the same A2A card) in this file only: no other file's history is copied in. */
  async upsert(path: string, message: DashboardProjectChatMessage): Promise<void> {
    const previous = this.queues.get(path) ?? Promise.resolve()
    const next = previous
      .catch(() => undefined)
      .then(async () => {
        const history = (await this.read(path).catch(() => null)) ?? []
        const key = a2aCardKey(message)
        const at = key ? history.findIndex((m) => a2aCardKey(m) === key) : -1
        if (at >= 0) history[at] = message
        else history.push(message)
        await this.write(path, history)
      })
    this.queues.set(path, next)
    try {
      await next
    } finally {
      if (this.queues.get(path) === next) this.queues.delete(path)
    }
  }
}
