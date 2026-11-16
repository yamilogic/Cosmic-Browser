import type { ProjectSource } from '../../../../../shared/dashboard-contract'
import { A2AResultEvent, A2ATaskEvent, emitA2AResult } from '../../../lib/a2a-bus'
import { cleanChannel } from './chat-helpers'

export function resolveChildChannel(
  sources?: ProjectSource[],
  targetAgent?: string,
  targetChan?: string
): { childSource?: ProjectSource; targetChannelId?: string } {
  const childSource = (sources ?? []).find(
    (s) => s.platform.toLowerCase() === (targetAgent || '').toLowerCase() && s.enabled !== false
  )
  let targetChannelId: string | undefined
  if (childSource?.channels && targetChan) {
    const cleanTarget = cleanChannel(targetChan)
    const matched = childSource.channels.find(
      (c) => c.id === targetChan || cleanChannel(c.name) === cleanTarget
    )
    if (matched) targetChannelId = matched.id
  }
  if (!targetChannelId && childSource?.channels && childSource.channels.length > 0) {
    targetChannelId = childSource.channels[0].id
  }
  return { childSource, targetChannelId }
}

export interface ExecuteA2ATaskParams {
  task: A2ATaskEvent
  projectId: string
  childSource?: ProjectSource | null
  targetChannelId?: string
  platformName?: string
}

/**
 * Autonomously executes an A2A delegation task and records received and completion
 * cards to the child agent's chat history on disk.
 */
export async function executeA2ATask({
  task,
  projectId,
  childSource,
  targetChannelId
}: ExecuteA2ATaskParams): Promise<A2AResultEvent> {
  const plat = task.toAgent
  const chanName = task.channel || 'channel'

  // 1. Record task received card in child agent chat history on disk
  if (childSource?.id) {
    void window.api.dashboard?.recordChatMessage?.({
      projectId,
      channelId: targetChannelId,
      sourceId: childSource.id,
      message: {
        role: 'assistant',
        content: '',
        atIso: task.createdAt,
        a2aReceived: task
      }
    })
  }

  let resultEvent: A2AResultEvent

  if (task.command === 'send') {
    try {
      const sendRes = await window.api.dashboard.sendMessage({
        projectId,
        channelId: targetChannelId || '',
        text: task.text || '',
        isAgent: true
      })

      const ok = Boolean(sendRes && sendRes.ok)
      resultEvent = {
        taskId: task.taskId,
        fromAgent: plat,
        toAgent: 'xomni',
        ok,
        summary: ok
          ? `Delivered "${task.text}" to #${chanName}`
          : `Delivery failed: ${sendRes?.error || 'Direct API error'}`,
        detail: task.text,
        completedAt: new Date().toISOString()
      }
    } catch (err: unknown) {
      resultEvent = {
        taskId: task.taskId,
        fromAgent: plat,
        toAgent: 'xomni',
        ok: false,
        summary: `Error dispatching to #${chanName}`,
        detail: err instanceof Error ? err.message : String(err),
        completedAt: new Date().toISOString()
      }
    }
  } else if (task.command === 'ai-ans') {
    try {
      const persona = task.persona || 'professional'
      const actionPrompt = `/ai-ans #${task.channel || targetChannelId || ''} [${persona}] : ${task.text || 'Please provide an appropriate response.'}`

      const chatRes = await window.api.dashboard.projectChat({
        projectId,
        message: actionPrompt,
        channelId: targetChannelId || undefined,
        sourceId: childSource?.id
      })

      const ok = Boolean(chatRes && chatRes.ok)
      resultEvent = {
        taskId: task.taskId,
        fromAgent: plat,
        toAgent: 'xomni',
        ok,
        summary: ok
          ? `Generated AI response and posted to #${chanName}`
          : `Failed to post AI response: ${(chatRes as { error?: string })?.error || 'Engine error'}`,
        completedAt: new Date().toISOString()
      }
    } catch (err: unknown) {
      resultEvent = {
        taskId: task.taskId,
        fromAgent: plat,
        toAgent: 'xomni',
        ok: false,
        summary: `Error generating AI reply for #${chanName}`,
        detail: err instanceof Error ? err.message : String(err),
        completedAt: new Date().toISOString()
      }
    }
  } else {
    // /ask or /chat-only: private channel query (zero external post)
    try {
      const queryPrompt = `/ask #${task.channel || targetChannelId || ''} : ${task.text || 'Please summarize the latest conversation.'}`

      const chatRes = await window.api.dashboard.projectChat({
        projectId,
        message: queryPrompt,
        channelId: targetChannelId || undefined,
        sourceId: childSource?.id
      })

      const ok = Boolean(chatRes && chatRes.ok)
      resultEvent = {
        taskId: task.taskId,
        fromAgent: plat,
        toAgent: 'xomni',
        ok,
        summary: ok
          ? `Queried #${chanName} privately (zero external post)`
          : `Query failed: ${(chatRes as { error?: string })?.error || 'Engine error'}`,
        completedAt: new Date().toISOString()
      }
    } catch (err: unknown) {
      resultEvent = {
        taskId: task.taskId,
        fromAgent: plat,
        toAgent: 'xomni',
        ok: false,
        summary: `Error querying #${chanName}`,
        detail: err instanceof Error ? err.message : String(err),
        completedAt: new Date().toISOString()
      }
    }
  }

  // 2. Record completion card in child agent chat history on disk
  if (childSource?.id) {
    void window.api.dashboard?.recordChatMessage?.({
      projectId,
      channelId: targetChannelId,
      sourceId: childSource.id,
      message: {
        role: 'assistant',
        content: '',
        atIso: resultEvent.completedAt,
        a2aResult: resultEvent
      }
    })
  }

  // 3. Emit result event to notify active listeners
  emitA2AResult(resultEvent)

  return resultEvent
}
