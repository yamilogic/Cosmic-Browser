import type { DashboardProjectChatMessage } from '../../../../../shared/dashboard-contract'
import { A2AResultEvent, A2ATaskEvent, emitA2AResult } from '../../../lib/a2a-bus'
import { runProjectChatAndWait } from './await-chat-run'
import type { ChannelTarget } from './resolve-child-channel'

export interface ExecuteA2ATaskParams {
  task: A2ATaskEvent
  projectId: string
  /** Where the task runs. When it has no channel, `target.error` explains why. */
  target: ChannelTarget
}

/**
 * The ONE executor of a delegated task (parent -> child). It runs the command for real, waits for
 * the real outcome, records the cards in the child's chat file, logs, and emits the result.
 *   send    posts the exact text to the channel
 *   ai-ans  generates an answer and POSTS it (fails if the post fails)
 *   ask     answers in chat only, never posts
 */
export async function executeA2ATask({ task, projectId, target }: ExecuteA2ATaskParams): Promise<A2AResultEvent> {
  const { source, channel } = target
  const chanName = channel?.name ?? task.channel ?? 'channel'

  const record = async (message: DashboardProjectChatMessage): Promise<void> => {
    if (!source || !channel) return
    try {
      await window.api.dashboard?.recordChatMessage?.({ projectId, message, channelId: channel.id, sourceId: source.id })
    } catch {
      /* history is best-effort; the result still goes back to the parent */
    }
  }
  const log = (level: 'info' | 'error', message: string): void => {
    try {
      void window.api.logs?.logAction?.('a2a', level, message, { projectId, taskId: task.taskId, channelId: channel?.id })
    } catch {
      /* logging must never break a delegation */
    }
  }
  const finish = async (ok: boolean, summary: string, detail?: string): Promise<A2AResultEvent> => {
    const result: A2AResultEvent = {
      taskId: task.taskId,
      fromAgent: task.toAgent,
      toAgent: 'xomni',
      ok,
      summary,
      detail,
      completedAt: new Date().toISOString()
    }
    await record({ role: 'assistant', content: '', atIso: result.completedAt, a2aResult: result })
    log(ok ? 'info' : 'error', `A2A ${task.command} #${chanName}: ${summary}`)
    emitA2AResult(result)
    return result
  }

  if (!source || !channel) return finish(false, target.error ?? `Could not find #${chanName}.`)

  await record({
    role: 'assistant',
    content: '',
    atIso: task.createdAt,
    a2aReceived: { ...task, channelId: channel.id, status: 'running' }
  })
  log('info', `A2A ${task.command} → #${chanName} (task ${task.taskId})`)

  const text = task.text ?? ''
  try {
    if (task.command === 'send') {
      const res = await window.api.dashboard.sendMessage({ projectId, channelId: channel.id, text, isAgent: true })
      return res?.ok
        ? finish(true, `Delivered "${text}" to #${chanName}`, text)
        : finish(false, `Delivery failed: ${res?.error || 'unknown error'}`, text)
    }
    if (task.command === 'ai-ans') {
      const persona = task.persona || 'professional'
      const out = await runProjectChatAndWait({
        projectId,
        message: `/ai-ans #${chan(channel.name)} [${persona}] : ${text || 'Please provide an appropriate response.'}`,
        channelId: channel.id,
        sourceId: source.id
      })
      const ok = out.ok && out.actionOk !== false
      return ok
        ? finish(true, `Generated an answer and posted it to #${chanName}`, out.content)
        : finish(false, `Could not post the AI answer to #${chanName}`, out.error || out.content)
    }
    // ask / read: answer in chat only. Nothing is posted anywhere.
    const out = await runProjectChatAndWait({
      projectId,
      message: `/ask : ${text || 'Please summarize the latest conversation.'}`,
      channelId: channel.id,
      sourceId: source.id
    })
    return out.ok
      ? finish(true, `Answered from #${chanName} (nothing was posted)`, out.content)
      : finish(false, `Could not answer from #${chanName}`, out.error)
  } catch (err) {
    return finish(false, `Error running ${task.command} on #${chanName}`, err instanceof Error ? err.message : String(err))
  }
}

const chan = (name: string): string => name.replace(/^[#@]+/, '')
