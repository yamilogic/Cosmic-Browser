import type { ProjectSourceChannel } from '../../../../../shared/dashboard-contract'
import type { DisplayChatMessage } from './chat-message-item'

export async function fetchUnifiedChatHistory({
  projectId,
  activeChannelId,
  socialSourceId,
  mode,
  activeChannel
}: {
  projectId: string
  activeChannelId: string | null
  socialSourceId?: string
  mode: string
  activeChannel: ProjectSourceChannel | null
}): Promise<DisplayChatMessage[]> {
  const query = activeChannelId
    ? { projectId, channelId: activeChannelId, sourceId: socialSourceId }
    : mode === 'social' && socialSourceId
      ? { projectId, sourceId: socialSourceId }
      : projectId

  try {
    const chatHistoryPromise = window.api.dashboard.getProjectChatHistory(query)
    const channelMessagesPromise =
      activeChannelId && typeof window.api.dashboard?.getMessages === 'function'
        ? window.api.dashboard
            .getMessages({
              projectId,
              channelId: activeChannelId,
              source: 'client',
              limit: 80
            })
            .catch(() => ({ messages: [] }))
        : Promise.resolve({ messages: [] })

    const [chatResult, channelPage] = await Promise.all([
      chatHistoryPromise,
      channelMessagesPromise
    ])

    const unified: DisplayChatMessage[] = []

    // 1. Channel messages (scraped from Slack or posted by user/agent)
    for (const m of channelPage?.messages || []) {
      const text = m.text || ''
      const hasAutoReplyText = Boolean(
        text &&
          (text.includes('Thanks for reaching out') ||
            text.includes('Thanks for mentioning me') ||
            text.includes('I received your message') ||
            text.includes('reviewing this and will get back to you'))
      )
      const isMine = Boolean(
        m.isMine ||
          m.userId === 'me' ||
          m.userName === 'You' ||
          m.userName === 'Cosmic AI' ||
          hasAutoReplyText
      )

      if (isMine) {
        if (hasAutoReplyText || m.userName === 'Cosmic AI') {
          unified.push({
            id: `slack-${m.channelId}-${m.ts}`,
            role: 'assistant',
            authorName: 'Cosmic AI',
            atIso: m.atIso || new Date(Number(m.ts) * 1000).toISOString(),
            content: m.text,
            isAutoReply: true
          })
        } else {
          unified.push({
            id: `slack-${m.channelId}-${m.ts}`,
            role: 'user',
            authorName: 'You',
            atIso: m.atIso || new Date(Number(m.ts) * 1000).toISOString(),
            content: m.text,
            isMine: true,
            pending: m.pending,
            failed: m.failed
          })
        }
      } else {
        const rawAuthor =
          m.userName && m.userName !== 'me'
            ? m.userName
            : activeChannel
              ? activeChannel.name
              : 'Contact'
        const cleanAuthor =
          rawAuthor
            .replace(/^[#@]+/, '')
            .replace(/\s*\(?you\)?$/i, '')
            .trim() || 'Contact'
        unified.push({
          id: `slack-${m.channelId}-${m.ts}`,
          role: 'client',
          authorName: `@${cleanAuthor}`,
          atIso: m.atIso || new Date(Number(m.ts) * 1000).toISOString(),
          content: m.text
        })
      }
    }

    // 2. Project chat messages (human <-> agent dialogs, action cards)
    for (let i = 0; i < (chatResult?.messages || []).length; i++) {
      const c = chatResult.messages[i]
      const cTime = new Date(c.atIso).getTime()
      const isA2ACard = Boolean((c as any).a2aTask || (c as any).a2aReceived || (c as any).a2aResult)
      const isDup = unified.some((u) => {
        if (isA2ACard) {
          if ((c as any).a2aTask && (u as any).a2aTask) {
            return (u as any).a2aTask.taskId === (c as any).a2aTask.taskId
          }
          if ((c as any).a2aReceived && (u as any).a2aReceived) {
            return (u as any).a2aReceived.taskId === (c as any).a2aReceived.taskId
          }
          if ((c as any).a2aResult && (u as any).a2aResult) {
            return (u as any).a2aResult.taskId === (c as any).a2aResult.taskId
          }
          return false
        }
        if (!c.content.trim()) return false
        return (
          u.content.trim() === c.content.trim() &&
          Math.abs(new Date(u.atIso).getTime() - cTime) < 5000
        )
      })
      if (!isDup) {
        unified.push({
          id: `pchat-${i}-${c.atIso}`,
          role: c.role,
          authorName: c.role === 'user' ? 'You' : 'Cosmic',
          atIso: c.atIso,
          content: c.content,
          sources: c.sources,
          stopped: c.stopped,
          isMine: c.role === 'user',
          failed: c.failed,
          a2aTask: (c as any).a2aTask,
          a2aReceived: (c as any).a2aReceived,
          a2aResult: (c as any).a2aResult
        })
      }
    }

    // 3. Sort chronologically
    unified.sort((a, b) => new Date(a.atIso).getTime() - new Date(b.atIso).getTime())
    return unified
  } catch {
    return []
  }
}
