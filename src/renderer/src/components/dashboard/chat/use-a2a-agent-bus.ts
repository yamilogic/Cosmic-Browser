import { useEffect } from 'react'
import type { ProjectSource } from '../../../../../shared/dashboard-contract'
import { registerAgentOnline, subscribeA2AResult, subscribeA2ATasks } from '../../../lib/a2a-bus'
import type { DisplayChatMessage } from './chat-message-item'
import { upsertById } from './message-list'
import { resolveChildChannel } from './resolve-child-channel'

/**
 * Child agent chat (one platform source, scoped to a channel): DISPLAY ONLY.
 *
 * Tasks are executed exactly once by the dispatcher (executeA2ATask); this hook only shows the
 * "task from Xomni" and result cards, and only
 *   - for tasks of THIS project (the bus is scoped by project), and
 *   - when the task targets the channel this chat is scoped to.
 * Everything is also persisted by the executor, so a reload shows the same cards.
 */
export function useA2AAgentBus({
  mode,
  socialSource,
  activeChannelId,
  projectId,
  platformName,
  setMessages,
  stickRef,
  scrollToBottom
}: {
  mode: string
  socialSource?: ProjectSource | null
  activeChannelId: string | null
  projectId: string
  platformName: string
  setMessages: React.Dispatch<React.SetStateAction<DisplayChatMessage[]>>
  stickRef: React.MutableRefObject<boolean>
  scrollToBottom: (smooth: boolean) => void
}): void {
  useEffect(() => {
    if (mode !== 'social' || !socialSource?.platform) return undefined
    const plat = socialSource.platform.toLowerCase() as 'slack' | 'teams' | 'whatsapp'
    const unregister = registerAgentOnline(plat, projectId)
    const offResults = new Set<() => void>()

    const unsubscribe = subscribeA2ATasks(
      plat,
      (task) => {
        const targetChannelId =
          task.channelId ?? resolveChildChannel([socialSource], plat, task.channel, { activeChannelId }).channel?.id
        if (!targetChannelId || targetChannelId !== activeChannelId) return

        const show = (message: DisplayChatMessage): void => {
          setMessages((prev) => upsertById(prev, message))
          stickRef.current = true
          scrollToBottom(true)
        }
        show({
          id: `a2a-rec-${task.taskId}`,
          role: 'assistant',
          authorName: 'Xomni Supervisor',
          atIso: task.createdAt,
          content: '',
          a2aReceived: { ...task, status: 'running' }
        })
        const off = subscribeA2AResult(task.taskId, (result) => {
          show({
            id: `a2a-res-${task.taskId}`,
            role: 'assistant',
            authorName: `${platformName} Agent`,
            atIso: result.completedAt,
            content: '',
            a2aResult: result
          })
          off()
          offResults.delete(off)
        })
        offResults.add(off)
      },
      projectId
    )

    return () => {
      unregister()
      unsubscribe()
      offResults.forEach((off) => off())
    }
  }, [mode, socialSource, activeChannelId, projectId, platformName, scrollToBottom, setMessages, stickRef])
}
