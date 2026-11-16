// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { AiSettingsSource } from './ai-settings'
import type { DashboardSource } from './sources'

/** One message in the Slack Chat tab (local delta store, names resolved best-effort). */
export interface DashboardChatMessage {
  /** Slack ts — unique within a channel. Optimistic messages use `temp-…`. */
  ts: string
  channelId: string
  channelName: string
  /** Slack user id (empty when the message has no author, e.g. some bot posts). */
  userId: string
  /** Display name when resolvable; falls back to the user id (ADR-0007). */
  userName: string
  /** Workspace this message came from. */
  source: DashboardSource
  text: string
  /** ISO timestamp derived from ts. */
  atIso: string
  /** true when the token owner wrote the message. */
  isMine: boolean
  /** optimistic message, not confirmed by Slack yet. */
  pending?: boolean
  /** optimistic message whose send failed. */
  failed?: boolean
}

export interface DashboardChatPage {
  messages: DashboardChatMessage[]
  /** Pass as `beforeTs` to load the next (older) page; null when exhausted. */
  nextBeforeTs: string | null
  hasMore: boolean
}

export interface DashboardChatQueryPayload {
  projectId: string
  /** Which workspace to read; undefined = the card's client workspace. */
  source?: DashboardSource
  /** undefined = every watched channel in that workspace. */
  channelId?: string
  /** Return messages strictly older than this Slack ts. */
  beforeTs?: string
  /** Page size (default 50, max 200). */
  limit?: number
}

export interface DashboardSendMessagePayload {
  projectId: string
  /** Which workspace to post into; undefined = the card's client workspace. */
  source?: DashboardSource
  channelId: string
  text: string
  isAgent?: boolean
}

export type DashboardSendErrorCode =
  | 'missing_scope'
  | 'not_connected'
  | 'channel_not_found'
  | 'invalid_text'
  | 'permission_denied'
  | 'slack_error'
  | 'browser_error'
  | 'unknown'

export interface DashboardSendAgentMessagePayload {
  projectId: string
  channelId: string
  text: string
  source?: DashboardSource
}

export interface DashboardSendAgentMessageResult {
  ok: boolean
  ts?: string
  error?: string
  code?: DashboardSendErrorCode
}

export interface DashboardSendMessageResult {
  ok: boolean
  message?: DashboardChatMessage
  error?: string
  code?: DashboardSendErrorCode
  /** Scope Slack requires when code = 'missing_scope'. */
  missingScope?: string
}

/** Slack token health for the Settings section — scopes + send capability. */
export interface DashboardChatTokenStatus {
  connected: boolean
  source: 'oauth' | 'manual' | 'none'
  teamName: string | null
  /** Masked token ("••••abcd") so the user can identify it; never the raw token. */
  maskedToken: string | null
  /** Granted scopes, or null when Slack's auth.test didn't report them. */
  scopes: string[] | null
  /** True when chat:write is present; false when known-missing; null when unknown. */
  canSend: boolean | null
  missingWriteScope: boolean
}

/* ===== Chat with project (read-only agent chat) ===== */

/** A message the answer is allowed to cite. Built by the host from the
 * retrieved context, never trusted from the model. */
export interface DashboardProjectChatSourceRef {
  source: DashboardSource
  channelId: string
  channelName: string
  ts: string
  permalink?: string
}

export interface DashboardProjectChatMessage {
  role: 'user' | 'assistant'
  content: string
  atIso: string
  /** Only assistant messages that finished normally carry sources. */
  sources?: DashboardProjectChatSourceRef[]
  /** Assistant answer was cut short by Stop. Partial text, no sources. */
  stopped?: boolean
  failed?: boolean
  error?: string
  a2aTask?: any
  a2aReceived?: any
  a2aResult?: any
}

export interface DashboardProjectChatPayload {
  projectId: string
  message: string
  /** Reserved for multiple threads; the current build stores one thread. */
  conversationId?: string
  /** Optional channel scope (e.g. C0CF72BSYKT) */
  channelId?: string
  /** Optional social source scope (e.g. src-browser-123) */
  sourceId?: string
  /** Re-run after an error without appending the user turn twice. */
  retry?: boolean
}

export type DashboardProjectChatHistoryQuery =
  | string
  | {
      projectId: string
      channelId?: string
      sourceId?: string
    }

export type DashboardProjectChatErrorCode =
  | 'PROJECT_NOT_FOUND'
  | 'AI_KEY_MISSING'
  | 'RUN_ACTIVE'
  | 'AUTH_INVALID'
  | 'RATE_LIMITED'
  | 'NETWORK'
  | 'CANCELLED'
  | 'INTERNAL'

export type DashboardProjectChatStartResult =
  { ok: true; runId: string } | { ok: false; code: DashboardProjectChatErrorCode; error: string }

export interface DashboardProjectChatChunkEvent {
  projectId: string
  runId: string
  chunk: string
}

export interface DashboardProjectChatDoneEvent {
  projectId: string
  runId: string
  content: string
  sources: DashboardProjectChatSourceRef[]
  stopped: boolean
  /** Set when the run executed an agent action (/send, /ai-ans, ...): whether that action succeeded. */
  actionOk?: boolean
}

export interface DashboardProjectChatErrorEvent {
  projectId: string
  runId: string
  code: DashboardProjectChatErrorCode
  error: string
  retryable: boolean
}

export interface DashboardProjectChatHistoryResult {
  messages: DashboardProjectChatMessage[]
}

/** Renderer-safe chat status: no key and no key mask. */
export interface DashboardProjectChatStatus {
  hasKey: boolean
  model: string
  modelSource: AiSettingsSource
  keySource: AiSettingsSource
}

/* ===== v2.7 — AI provider settings (global + per project) ===== */
