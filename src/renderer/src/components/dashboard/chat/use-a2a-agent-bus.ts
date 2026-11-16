import { useEffect } from 'react'
import type { ProjectSource, ProjectSourceChannel } from '../../../../../shared/dashboard-contract'
import {
  A2AResultEvent,
  emitA2AResult,
  registerAgentOnline,
  subscribeA2ATasks
} from '../../../lib/a2a-bus'
import { cleanChannel } from './chat-helpers'
import type { DisplayChatMessage } from './chat-message-item'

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
}) {
  useEffect(() => {
    if (mode !== 'social' || !socialSource?.platform) return undefined
    const plat = socialSource.platform.toLowerCase() as 'slack' | 'teams' | 'whatsapp'
    const unregister = registerAgentOnline(plat)

    const unsubscribe = subscribeA2ATasks(plat, async (task) => {
      // Resolve channel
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
      void window.api.dashboard?.recordChatMessage?.({
        projectId,
        channelId: targetChannelId || undefined,
        sourceId: socialSource.id,
        message: {
          role: 'assistant',
          content: '',
          atIso: task.createdAt,
          a2aReceived: task
        }
      })
      stickRef.current = true
      scrollToBottom(true)

      // Execute command autonomously
      if (task.command === 'send' && task.text) {
        try {
          const sendRes = await window.api.dashboard.sendMessage({
            projectId,
            channelId: targetChannelId || '',
            text: task.text,
            isAgent: true
          })

          const success = Boolean(sendRes && sendRes.ok)
          const resultEvent: A2AResultEvent = {
            taskId: task.taskId,
            fromAgent: plat,
            toAgent: 'xomni',
            ok: success,
            summary: success
              ? `Delivered "${task.text}" to #${task.channel || 'channel'}`
              : `Delivery failed: ${sendRes?.error || 'Direct API error'}`,
            completedAt: new Date().toISOString()
          }

          emitA2AResult(resultEvent)

          const resultMsg: DisplayChatMessage = {
            id: `a2a-res-${task.taskId}`,
            role: 'assistant',
            authorName: `${platformName} Agent`,
            atIso: resultEvent.completedAt,
            content: '',
            a2aResult: resultEvent
          }
          setMessages((prev) => [...prev, resultMsg])
          void window.api.dashboard?.recordChatMessage?.({
            projectId,
            channelId: targetChannelId || undefined,
            sourceId: socialSource.id,
            message: {
              role: 'assistant',
              content: '',
              atIso: resultEvent.completedAt,
              a2aResult: resultEvent
            }
          })
          stickRef.current = true
          scrollToBottom(true)
        } catch (err: any) {
          const resultEvent: A2AResultEvent = {
            taskId: task.taskId,
            fromAgent: plat,
            toAgent: 'xomni',
            ok: false,
            summary: `Error dispatching to #${task.channel || 'channel'}`,
            detail: err?.message,
            completedAt: new Date().toISOString()
          }
          emitA2AResult(resultEvent)
        }
      } else if (task.command === 'ai-ans') {
        try {
          const targetName = task.channel || targetChannelId || ''
          const actionPrompt = `/ai-ans #${targetName} [professional] : ${task.text || 'Please provide an appropriate response.'}`

          const chatRes = await window.api.dashboard.projectChat({
            projectId,
            message: actionPrompt,
            channelId: targetChannelId || undefined,
            sourceId: socialSource.id
          })

          const success = Boolean(chatRes && chatRes.ok)
          const resultEvent: A2AResultEvent = {
            taskId: task.taskId,
            fromAgent: plat,
            toAgent: 'xomni',
            ok: success,
            summary: success
              ? `Generated AI response and posted to #${task.channel || 'channel'}`
              : `Failed to generate AI response: ${(chatRes as any)?.error || 'Engine error'}`,
            completedAt: new Date().toISOString()
          }
          emitA2AResult(resultEvent)

          const resultMsg: DisplayChatMessage = {
            id: `a2a-res-${task.taskId}`,
            role: 'assistant',
            authorName: `${platformName} Agent`,
            atIso: resultEvent.completedAt,
            content: '',
            a2aResult: resultEvent
          }
          setMessages((prev) => [...prev, resultMsg])
          void window.api.dashboard?.recordChatMessage?.({
            projectId,
            channelId: targetChannelId || undefined,
            sourceId: socialSource.id,
            message: {
              role: 'assistant',
              content: '',
              atIso: resultEvent.completedAt,
              a2aResult: resultEvent
            }
          })
          stickRef.current = true
          scrollToBottom(true)
        } catch (err: any) {
          const resultEvent: A2AResultEvent = {
            taskId: task.taskId,
            fromAgent: plat,
            toAgent: 'xomni',
            ok: false,
            summary: `AI generation failed for #${task.channel || 'channel'}`,
            detail: err?.message,
            completedAt: new Date().toISOString()
          }
          emitA2AResult(resultEvent)
        }
      }
    })

    return () => {
      unregister()
      unsubscribe()
    }
  }, [mode, socialSource, activeChannelId, projectId, platformName, scrollToBottom, setMessages, stickRef])
}
