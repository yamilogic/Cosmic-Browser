// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { SidebarState } from './sidebar'
import type { DashboardSource } from './sources'

export type InsightStatus = 'on-track' | 'at-risk' | 'blocked' | 'waiting-on-client'

export type InsightMood = 'good' | 'neutral' | 'tense'

export type InsightUrgency = 'low' | 'normal' | 'high'

export interface InsightClientMessage {
  who: string
  whenIso: string | null
  quote: string
  source?: DashboardSource
  channelId?: string
  ts?: string
  permalink?: string
}

/** One thing that happened (evidence-linked). */
export interface InsightHighlight {
  what: string
  who?: string
  whenIso?: string
}

/** Something that is stuck, and who owns it. */
export interface InsightBlocker {
  what: string
  owner?: string
  sinceIso?: string
}

/** A promise made in chat (owner + what). */
export interface InsightCommitment {
  who?: string
  what: string
  dueIso?: string
}

/** An agreed decision in chat. */
export interface InsightDecision {
  what: string
  who?: string
  whenIso?: string
}

export interface ProjectInsight {
  status: InsightStatus
  /** Why that status (≤15 words, evidence based). */
  statusReason: string
  /** "old → new" when the status changed with this refresh (else empty). */
  statusChange: string
  mood: InsightMood
  /** Why that mood (≤12 words). */
  moodReason: string
  /** Verbatim client quote behind the mood (empty when none). */
  moodQuote: string
  /** 0-100 */
  progress: number
  progressEvidence: string
  situationLine: string
  /** ≤12 words — the single most important thing that just changed. */
  recentLine: string
  highlights: InsightHighlight[]
  blockers: InsightBlocker[]
  nextStep: string
  dates: { startDate?: string; endDate?: string; evidence?: string }
  clientAsk: {
    needsReply: boolean
    urgency: InsightUrgency
    lastClientMessage: InsightClientMessage | null
    openQuestions: string[]
  }
  commitments: InsightCommitment[]
  decisions: InsightDecision[]
  risks: string[]
  keywords: string[]

  /* ===== v2.4 — Project Guide & Attention sidebar fields ===== */
  /** Client requirements explicitly stated (source: PDF/DOCX/chat) */
  requirements: InsightRequirement[]
  /** Scope: in-scope and out-of-scope items */
  scope: { in: string[]; out: string[] }
  /** Deliverables with status */
  deliverables: InsightDeliverable[]
  /** Files shared in the workspace */
  files: InsightFile[]
  /** People involved */
  people: InsightPerson[]
  /** Milestones with dates and completion */
  milestones: InsightMilestone[]
}

export interface InsightRequirement {
  text: string
  /** Source file name if from attachment (PDF/DOCX) */
  sourceFile?: string
  /** Who said it */
  who?: string
  /** When (ISO timestamp) */
  whenIso?: string
}

export interface InsightDeliverable {
  name: string
  /** 'done' | 'in-progress' | 'pending' | 'not-started' */
  status: 'done' | 'in-progress' | 'pending' | 'not-started'
}

export interface InsightFile {
  name: string
  /** 'pdf' | 'docx' | 'link' | 'image' | 'other' */
  type: 'pdf' | 'docx' | 'link' | 'image' | 'other'
  who?: string
  whenIso?: string
  url?: string
}

export interface InsightPerson {
  name: string
  role?: string
  /** 'client' | 'us' */
  side: 'client' | 'us'
}

export interface InsightMilestone {
  label: string
  dateIso: string | null
  done: boolean
}

export interface InsightHistoryEntryContract {
  atIso: string
  newMessageCount: number
  insight: ProjectInsight
  /** Slack ts cursor position this insight covered (delta tracking). */
  cursorAtSummarize?: string
  /** 'ai' = NVIDIA NIM, 'heuristic' = local fallback (no key / API failure). */
  source?: 'ai' | 'heuristic'
  /** model that produced this insight (shown on the card) */
  model?: string
  /** Status before this refresh — lets the timeline show "at-risk → on-track". */
  previousStatus?: InsightStatus

  /* v2.4 — sidebar state snapshot at this insight */
  sidebarState?: { left: SidebarState; right: SidebarState }
}

/* ===== v2.6 — Slack Chat tab (local history + replies) ===== */
