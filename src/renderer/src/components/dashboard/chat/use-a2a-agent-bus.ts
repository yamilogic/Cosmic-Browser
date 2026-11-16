import { useEffect } from 'react'
import type { ProjectSource, ProjectSourceChannel } from '../../../../../shared/dashboard-contract'
import { registerAgentOnline, subscribeA2ATasks } from '../../../lib/a2a-bus'
import { cleanChannel } from './chat-helpers'
import type { DisplayChatMessage } from './chat-message-item'
import { executeA2ATask } from './a2a-execution-runner'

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
    const unregister = registerAgentOnline(plat)

    const unsubscribe = subscribeA2ATasks(plat, async (task) => {
      let targetChannelId = activeChannelId
      if (task.channel && socialSource.channels) {
        const cleanTarget = cleanChannel(task.channel)
        const matched = (socialSource.channels as ProjectSourceChannel[]).find(
          (c) => c.id === task.channel || cleanChannel(c.name) === cleanTarget
        )
        if (matched) targetChannelId = matched.id
      }
      if (!targetChannelId && socialSource.channels && socialSource.channels.length > 0) {
        targetChannelId = socialSource.channels[0].id
      }

      // Append received task card to child agent chat
      const recMsg: DisplayChatMessage = {
        id: `a2a-rec-${task.taskId}`,
        role: 'assistant',
        authorName: 'Xomni Supervisor',
        atIso: task.createdAt,
        content: '',
        a2aReceived: task
      }
      setMessages((prev) => [...prev, recMsg])
      stickRef.current = true
      scrollToBottom(true)

      const resultEvent = await executeA2ATask({
        task,
        projectId,
        childSource: socialSource,
        targetChannelId: targetChannelId || undefined,
        platformName
      })

      const resMsg: DisplayChatMessage = {
        id: `a2a-res-${task.taskId}`,
        role: 'assistant',
        authorName: `${platformName} Agent`,
        atIso: resultEvent.completedAt,
        content: '',
        a2aResult: resultEvent
      }
      setMessages((prev) => [...prev, resMsg])
      stickRef.current = true
      scrollToBottom(true)
    })

    return () => {
      unregister()
      unsubscribe()
    }
  }, [mode, socialSource, activeChannelId, projectId, platformName, scrollToBottom, setMessages, stickRef])
}
