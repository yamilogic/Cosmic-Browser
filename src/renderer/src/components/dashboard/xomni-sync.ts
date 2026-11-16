/**
 * Real-time event synchronization bus for Xomni Chat Panels.
 * Enables simultaneous synchronization between the sidebar Xomni panel
 * and the main workspace "Talk to Project AI" tab.
 */

export interface XomniSyncUserMessage {
  id: string
  role: 'user'
  authorName: string
  content: string
  atIso: string
}

export interface XomniSyncEvent {
  projectId: string
  scope?: 'xomni' | 'social'
  sourceId?: string
  channelId?: string
  type: 'user-message' | 'stream-chunk' | 'stream-done' | 'stream-error' | 'clear-chat'
  payload?: any
}

type XomniSyncListener = (event: XomniSyncEvent) => void

const listeners = new Set<XomniSyncListener>()

export function emitXomniSync(event: XomniSyncEvent): void {
  for (const listener of listeners) {
    try {
      listener(event)
    } catch {
      // Ignore errors in listener handlers
    }
  }
}

export function subscribeXomniSync(listener: XomniSyncListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
