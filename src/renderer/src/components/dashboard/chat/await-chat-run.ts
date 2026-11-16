import type { DashboardProjectChatPayload } from '../../../../../shared/dashboard-contract'

export interface ChatRunOutcome {
  ok: boolean
  /** The assistant's reply text (for /ai-ans the generated answer, for /ask the answer). */
  content: string
  error?: string
  /** Present when the run executed an agent action: did that action succeed (e.g. the post)? */
  actionOk?: boolean
}

/**
 * Starts a project-chat run and waits for its REAL end (done or error event). `projectChat` itself
 * only returns {ok, runId} when the run STARTS, which used to be reported as "completed".
 * Listeners are attached before the run starts so a fast run cannot finish unobserved.
 */
export async function runProjectChatAndWait(
  payload: DashboardProjectChatPayload,
  timeoutMs = 120_000
): Promise<ChatRunOutcome> {
  const api = window.api.dashboard
  const finished = new Map<string, ChatRunOutcome>()
  let waiting: { runId: string; resolve: (o: ChatRunOutcome) => void } | null = null
  const settle = (runId: string, outcome: ChatRunOutcome): void => {
    finished.set(runId, outcome)
    if (waiting?.runId === runId) waiting.resolve(outcome)
  }
  const offDone = api.onProjectChatDone((e) => {
    if (e.projectId === payload.projectId) settle(e.runId, { ok: true, content: e.content, actionOk: e.actionOk })
  })
  const offError = api.onProjectChatError((e) => {
    if (e.projectId === payload.projectId) settle(e.runId, { ok: false, content: '', error: e.error })
  })
  try {
    const start = await api.projectChat(payload)
    if (!start.ok) return { ok: false, content: '', error: start.error }
    const early = finished.get(start.runId)
    if (early) return early
    return await new Promise<ChatRunOutcome>((resolve) => {
      const timer = setTimeout(
        () => resolve({ ok: false, content: '', error: 'The agent did not finish in time.' }),
        timeoutMs
      )
      waiting = {
        runId: start.runId,
        resolve: (o) => {
          clearTimeout(timer)
          resolve(o)
        }
      }
    })
  } finally {
    offDone()
    offError()
  }
}
