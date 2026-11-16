import type { DashboardProjectChatMessage, ProjectSource } from '../../../../../shared/dashboard-contract'
import { A2AResultEvent, A2ATaskEvent, emitA2ATask } from '../../../lib/a2a-bus'
import { executeA2ATask } from './a2a-execution-runner'
import type { DisplayChatMessage } from './chat-message-item'
import type { Delegation } from './parse-delegation'
import { resolveChildChannel } from './resolve-child-channel'

export interface DelegateParams {
  text: string
  delegation: Delegation
  projectId: string
  sources?: ProjectSource[]
  /** Insert or replace (by id) a message in the parent chat view. */
  upsertLocal: (message: DisplayChatMessage) => void
}

const NEEDS_TEXT = 'Add the text after a colon, e.g. `@slack #channel /send : hello`.'

/**
 * Parent (Xomni) -> child agent. Persists EVERYTHING the parent shows (the user's turn, the task card
 * with its status, the child's result with the answer) so nothing disappears on the next reload, runs
 * the task through the single executor, and returns the result.
 */
export async function delegateToChild({
  text,
  delegation,
  projectId,
  sources,
  upsertLocal
}: DelegateParams): Promise<A2AResultEvent | null> {
  const persist = async (message: DashboardProjectChatMessage): Promise<void> => {
    try {
      await window.api.dashboard?.recordChatMessage?.({ projectId, message })
    } catch {
      /* best effort */
    }
  }
  const now = (): string => new Date().toISOString()

  await persist({ role: 'user', content: text, atIso: now() })

  if (!delegation.payload.trim()) {
    const notice: DisplayChatMessage = { id: `notice-${Date.now()}`, role: 'assistant', authorName: 'Xomni Supervisor', atIso: now(), content: NEEDS_TEXT }
    upsertLocal(notice)
    await persist({ role: 'assistant', content: NEEDS_TEXT, atIso: notice.atIso })
    return null
  }

  const target = resolveChildChannel(sources, delegation.targetAgent, delegation.channel)
  const taskId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const task: A2ATaskEvent = {
    taskId,
    fromAgent: 'xomni',
    toAgent: delegation.targetAgent,
    projectId,
    platform: delegation.targetAgent,
    channel: delegation.channel,
    channelId: target.channel?.id,
    command: delegation.command,
    text: delegation.payload,
    persona: delegation.persona,
    status: 'pending',
    createdAt: now()
  }

  const dispatchCard = (status: A2ATaskEvent['status']): DisplayChatMessage => ({
    id: `a2a-dispatch-${taskId}`,
    role: 'assistant',
    authorName: 'Xomni Supervisor',
    atIso: task.createdAt,
    content: '',
    a2aTask: { ...task, status }
  })
  upsertLocal(dispatchCard('pending'))
  await persist({ role: 'assistant', content: '', atIso: task.createdAt, a2aTask: { ...task, status: 'pending' } })
  emitA2ATask(task) // open child panels of THIS project show the "task received" card

  const result = await executeA2ATask({ task, projectId, target })

  const status = result.ok ? 'done' : 'failed'
  upsertLocal(dispatchCard(status))
  await persist({ role: 'assistant', content: '', atIso: task.createdAt, a2aTask: { ...task, status } })
  upsertLocal({
    id: `a2a-res-${taskId}`,
    role: 'assistant',
    authorName: `${delegation.targetAgent.charAt(0).toUpperCase() + delegation.targetAgent.slice(1)} Agent`,
    atIso: result.completedAt,
    content: '',
    a2aResult: result
  })
  await persist({ role: 'assistant', content: '', atIso: result.completedAt, a2aResult: result })
  return result
}
