import React, { useCallback, useState } from 'react'
import type { DisplayChatMessage } from './chat-message-item'
import type { ProjectSource } from '../../../../../shared/dashboard-contract'
import { emitXomniSync } from '../xomni-sync'

export interface UseDirectPlatformReplyParams {
  projectId: string
  activeChannelId: string | null
  platformName: string
  socialSource?: ProjectSource | null
  draft: string
  setDraft: (text: string) => void
  setMessages: React.Dispatch<React.SetStateAction<DisplayChatMessage[]>>
  setNotice: (notice: string | null) => void
  setFailure: (failure: null) => void
  scrollToBottom: (smooth: boolean) => void
  stickRef: React.MutableRefObject<boolean>
}

export interface UseDirectPlatformReplyReturn {
  sendingReply: boolean
  sendDirectPlatformReply: (textOverride?: string) => Promise<void>
}

export function useDirectPlatformReply({
  projectId,
  activeChannelId,
  platformName,
  socialSource,
  draft,
  setDraft,
  setMessages,
  setNotice,
  setFailure,
  scrollToBottom,
  stickRef
}: UseDirectPlatformReplyParams): UseDirectPlatformReplyReturn {
  const [sendingReply, setSendingReply] = useState(false)

  const sendDirectPlatformReply = useCallback(
    async (textOverride?: string): Promise<void> => {
      const text = (textOverride ?? draft).trim()
      if (!text || !activeChannelId || sendingReply) return

      const tempId = `temp-${Date.now()}`
      const tempMsg: DisplayChatMessage = {
        id: tempId,
        role: 'user',
        authorName: 'You',
        atIso: new Date().toISOString(),
        content: text,
        isMine: true,
        pending: true
      }

      setDraft('')
      setSendingReply(true)
      setFailure(null)
      setNotice(null)
      setMessages((prev) => [...prev, tempMsg])
      emitXomniSync({
        projectId,
        scope: 'social',
        channelId: activeChannelId,
        sourceId: socialSource?.id,
        type: 'user-message',
        payload: tempMsg
      })
      stickRef.current = true
      scrollToBottom(true)

      try {
        const res = await window.api.dashboard.sendMessage({
          projectId,
          channelId: activeChannelId,
          text
        })

        if (res.ok && res.message) {
          const sent = res.message
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempId
                ? {
                    id: `${platformName.toLowerCase()}-${sent.channelId}-${sent.ts}`,
                    role: 'user',
                    authorName: 'You',
                    atIso: sent.atIso,
                    content: sent.text,
                    isMine: true,
                    pending: false
                  }
                : m
            )
          )
        } else {
          setMessages((prev) =>
            prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m))
          )
          setNotice(res.error || `Failed to send message to ${platformName}.`)
        }
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m))
        )
        setNotice(err instanceof Error ? err.message : `Error sending message to ${platformName}.`)
      } finally {
        setSendingReply(false)
      }
    },
    [
      draft,
      activeChannelId,
      sendingReply,
      projectId,
      platformName,
      scrollToBottom,
      socialSource?.id,
      setDraft,
      setFailure,
      setMessages,
      setNotice,
      stickRef
    ]
  )

  return { sendingReply, sendDirectPlatformReply }
}
