import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  DashboardProjectChatErrorCode,
  DashboardProjectChatPayload,
  DashboardProjectChatSourceRef,
  DashboardProjectChatStatus,
  ProjectSource,
  ProjectSourceChannel
} from '../../../../shared/dashboard-contract'
import SocialChannelSidebar from './SocialChannelSidebar'
import type { AutocompleteItem } from './ComposerAutocompletePopover'
import type { XomniModeKey } from './workspace-nav'
import { emitXomniSync, subscribeXomniSync } from './xomni-sync'
import {
  copyText,
  dropOptimisticUser,
  extractDirectSendText,
  formatChannelDisplayName,
  formatShortModelName,
  isSlashCommandOrExplicitDispatch,
  retryableCode
} from './chat/chat-helpers'
import { DisplayChatMessage } from './chat/chat-message-item'
import { ChatHead } from './chat/chat-head'
import { ChatLogView } from './chat/chat-log-view'
import { ChatComposerBar } from './chat/chat-composer-bar'
import { fetchUnifiedChatHistory } from './chat/chat-history-loader'
import { useAutoReplyPolicy } from './chat/use-auto-reply-policy'
import { useA2AAgentBus } from './chat/use-a2a-agent-bus'
import {
  A2ATaskEvent,
  emitA2ATask,
  isAgentOnline,
  subscribeA2AResult
} from '../../lib/a2a-bus'

export { formatChannelDisplayName, formatShortModelName }
export type { DisplayChatMessage }

interface AgentChatPanelProps {
  projectName: string
  projectId: string
  mode: XomniModeKey | 'social'
  socialSource?: ProjectSource | null
  sources?: ProjectSource[]
  /** Optional question handed to the project chat on mount. */
  initialQuestion?: string | null
  onConsumeInitial?: () => void
  onOpenSettings?: () => void
  onOpenControl?: (sourceId?: string) => void
  onOpenLiveEmbed?: () => void
  onOpenSource?: (ref: DashboardProjectChatSourceRef) => void
  onBack?: () => void
  onToggleSidebar?: () => void
  onOpenFull?: () => void
  isSplitMode?: boolean
}

type RetryMode = 'append' | 'retry' | 'none'

interface ChatFailure {
  message: string
  retryable: boolean
  mode: RetryMode
  question: string
}

export default function AgentChatPanel({
  projectName,
  projectId,
  mode,
  socialSource,
  sources,
  initialQuestion,
  onConsumeInitial,
  onOpenSettings,
  onOpenControl,
  onOpenLiveEmbed,
  onOpenSource,
  onBack,
  onToggleSidebar,
  onOpenFull,
  isSplitMode = false
}: AgentChatPanelProps): React.ReactElement {
  const [messages, setMessages] = useState<DisplayChatMessage[]>([])
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [status, setStatus] = useState<DashboardProjectChatStatus | null>(null)
  const [draft, setDraft] = useState<string>(() => initialQuestion ?? '')
  const [streaming, setStreaming] = useState(false)
  const [streamText, setStreamText] = useState('')
  const [stopping, setStopping] = useState(false)
  const [failure, setFailure] = useState<ChatFailure | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [showJump, setShowJump] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [sendingReply, setSendingReply] = useState(false)

  // Autocomplete state
  const [autocompleteTrigger, setAutocompleteTrigger] = useState<'@' | '#' | '/' | null>(null)
  const [autocompleteQuery, setAutocompleteQuery] = useState<string>('')
  const [triggerPos, setTriggerPos] = useState<number>(-1)
  const justSelectedRef = useRef<boolean>(false)

  // Track active channel when in social mode
  const [activeChannelId, setActiveChannelId] = useState<string | null>(() => {
    if (mode === 'social' && socialSource?.channels && socialSource.channels.length > 0) {
      const firstEnabled = socialSource.channels.find((c) => c.enabled !== false)
      return firstEnabled ? firstEnabled.id : null
    }
    return null
  })

  // Synchronize active channel when switching sources or mode
  useEffect(() => {
    if (mode === 'social' && socialSource?.channels && socialSource.channels.length > 0) {
      const firstEnabled = socialSource.channels.find((c) => c.enabled !== false)
      setActiveChannelId(firstEnabled ? firstEnabled.id : null)
    } else {
      setActiveChannelId(null)
    }
  }, [mode, socialSource?.id])

  const activeChannel = useMemo(() => {
    if (!activeChannelId || !socialSource?.channels) return null
    return socialSource.channels.find((c) => c.id === activeChannelId) ?? null
  }, [activeChannelId, socialSource])

  const currentSource = useMemo(() => {
    if (socialSource) return socialSource
    if (activeChannelId && sources) {
      return sources.find((s) => (s.channels ?? []).some((c) => c.id === activeChannelId)) ?? null
    }
    return null
  }, [socialSource, activeChannelId, sources])

  const platformName = useMemo(() => {
    const plat = currentSource?.platform || socialSource?.platform
    if (plat === 'whatsapp') return 'WhatsApp'
    if (plat === 'teams') return 'Teams'
    return 'Slack'
  }, [currentSource, socialSource])

  const {
    masterPolicy,
    masterPersona,
    handleUpdatePolicy,
    handleUpdatePersona
  } = useAutoReplyPolicy({
    mode,
    projectId,
    sources,
    socialSource,
    activeChannel,
    setNotice
  })

  const handleDraftChange = useCallback((text: string) => {
    setDraft(text)
    const textarea = composerRef.current
    if (!textarea) return

    const cursor = textarea.selectionStart ?? text.length
    const textBeforeCursor = text.slice(0, cursor)

    const match = textBeforeCursor.match(/(?:^|\s)([@#/])([a-zA-Z0-9_-]*)$/)
    if (match) {
      setAutocompleteTrigger(match[1] as '@' | '#' | '/')
      setAutocompleteQuery(match[2] || '')
      setTriggerPos(cursor - (match[2]?.length || 0) - 1)
    } else {
      setAutocompleteTrigger(null)
      setAutocompleteQuery('')
      setTriggerPos(-1)
    }
  }, [])

  const handleSelectAutocomplete = useCallback(
    (item: AutocompleteItem) => {
      const textarea = composerRef.current
      if (!textarea || triggerPos < 0) return

      justSelectedRef.current = true
      setTimeout(() => {
        justSelectedRef.current = false
      }, 150)

      const before = draft.slice(0, triggerPos)
      const after = draft.slice(textarea.selectionStart ?? draft.length)
      const nextDraft = `${before}${item.insertText}${after}`
      setDraft(nextDraft)
      setAutocompleteTrigger(null)
      setAutocompleteQuery('')
      setTriggerPos(-1)

      setTimeout(() => {
        textarea.focus()
        const newCursorPos = before.length + item.insertText.length
        textarea.setSelectionRange(newCursorPos, newCursorPos)
      }, 10)
    },
    [draft, triggerPos]
  )

  const allAvailableChannels = useMemo(() => {
    if (mode === 'social' && socialSource?.channels && socialSource.channels.length > 0) {
      return socialSource.channels.map((ch) => ({
        ...ch,
        platform: socialSource.platform || 'slack',
        workspaceName: socialSource.workspaceName
      }))
    }
    const list: (ProjectSourceChannel & { platform?: string; workspaceName?: string })[] = []
    const seen = new Set<string>()
    for (const src of sources || []) {
      if (src.enabled === false) continue
      for (const ch of src.channels || []) {
        const key = `${src.platform || 'slack'}:${ch.id || ch.name}`
        if (!seen.has(key)) {
          seen.add(key)
          list.push({
            ...ch,
            platform: src.platform || 'slack',
            workspaceName: src.workspaceName
          })
        }
      }
    }
    if (list.length > 0) return list
    return activeChannel ? [{ ...activeChannel, platform: socialSource?.platform || 'slack' }] : []
  }, [mode, socialSource, sources, activeChannel])

  const runIdRef = useRef<string | null>(null)
  const completedRef = useRef<Set<string>>(new Set())
  const pendingInitialRef = useRef<string | null>(null)
  const lastQuestionRef = useRef('')
  const stickRef = useRef(true)
  const scrollRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const composingRef = useRef(false)

  const keyMissing = status !== null && !status.hasKey

  const scrollToBottom = useCallback((smooth: boolean): void => {
    const element = scrollRef.current
    if (!element) return
    const behavior = smooth ? 'smooth' : 'auto'
    try {
      element.scrollTo({ top: element.scrollHeight, behavior })
    } catch {
      element.scrollTop = element.scrollHeight
    }
  }, [])

  const handleScroll = useCallback((): void => {
    const element = scrollRef.current
    if (!element) return
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight
    const nearBottom = distance < 48
    stickRef.current = nearBottom
    setShowJump(!nearBottom)
  }, [])

  const jumpToLatest = useCallback((): void => {
    stickRef.current = true
    setShowJump(false)
    scrollToBottom(true)
  }, [scrollToBottom])

  const openModelSettings = useCallback((): void => {
    try {
      window.history.replaceState(null, '', '#project-ai-settings')
    } catch {
      /* file:// history is best-effort */
    }
    onOpenSettings?.()
  }, [onOpenSettings])

  // ---- unified channel & chat history loader ----------------------------
  const loadChannelAndChatHistory = useCallback(async (): Promise<void> => {
    const unified = await fetchUnifiedChatHistory({
      projectId,
      activeChannelId,
      socialSourceId: socialSource?.id,
      mode,
      activeChannel
    })
    setMessages(unified)
  }, [projectId, activeChannelId, socialSource?.id, mode, activeChannel])

  const streamingRef = useRef(streaming)
  streamingRef.current = streaming

  useEffect(() => {
    let cancelled = false
    setLoadingHistory(true)
    loadChannelAndChatHistory()
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoadingHistory(false)
      })

    const offSnapshot =
      typeof window.api.dashboard?.onSnapshotChanged === 'function'
        ? window.api.dashboard.onSnapshotChanged(() => {
            if (!cancelled) void loadChannelAndChatHistory()
          })
        : () => {}

    if (activeChannelId && socialSource?.platform === 'whatsapp' && typeof window.api.dashboard?.syncNow === 'function') {
      void window.api.dashboard.syncNow({ projectId }).catch(() => undefined)
    }

    let timer: NodeJS.Timeout | null = null
    if (activeChannelId) {
      timer = setInterval(() => {
        if (!cancelled && !streamingRef.current) void loadChannelAndChatHistory()
      }, 5000)
    }

    return () => {
      cancelled = true
      offSnapshot()
      if (timer) clearInterval(timer)
    }
  }, [loadChannelAndChatHistory, activeChannelId])

  // ---- direct message sending to current active platform channel --------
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
    [draft, activeChannelId, sendingReply, projectId, platformName, scrollToBottom, socialSource?.id]
  )

  const refreshStatus = useCallback((): void => {
    void window.api.dashboard
      .getProjectChatStatus(projectId)
      .then((next) => setStatus(next))
      .catch(() => undefined)
  }, [projectId])

  useEffect(() => {
    refreshStatus()
    return window.api.dashboard.onConfigChanged(() => refreshStatus())
  }, [refreshStatus])

  // ---- stream subscriptions --------------------------------------------
  const onChunk = useCallback(
    (event: { projectId: string; runId: string; chunk: string }): void => {
      if (event.projectId !== projectId) return
      if (runIdRef.current && event.runId !== runIdRef.current) return
      setStreaming(true)
      setStreamText((previous) => previous + event.chunk)
    },
    [projectId]
  )

  const onDone = useCallback(
    (event: {
      projectId: string
      runId: string
      reply?: string
      content?: string
      sources?: DashboardProjectChatSourceRef[]
      stopped?: boolean
    }): void => {
      if (event.projectId !== projectId) return
      if (runIdRef.current && event.runId !== runIdRef.current) return
      completedRef.current.add(event.runId)
      runIdRef.current = null
      setStreaming(false)
      setStopping(false)
      setStreamText('')
      const text = event.reply ?? event.content
      if (text) {
        setMessages((previous) => [
          ...previous,
          {
            id: `asst-${Date.now()}`,
            role: 'assistant',
            authorName: 'Cosmic',
            content: text,
            atIso: new Date().toISOString(),
            sources: event.sources,
            stopped: event.stopped
          }
        ])
      } else if (event.stopped) {
        setNotice('Stopped before an answer was written.')
      }
    },
    [projectId]
  )

  const onError = useCallback(
    (event: {
      projectId: string
      runId: string
      code: DashboardProjectChatErrorCode
      error: string
      retryable: boolean
    }): void => {
      if (event.projectId !== projectId) return
      if (runIdRef.current && event.runId !== runIdRef.current) return
      completedRef.current.add(event.runId)
      runIdRef.current = null
      setStreaming(false)
      setStopping(false)
      setStreamText('')
      setFailure({
        message: event.error,
        retryable: event.retryable,
        mode: 'retry',
        question: lastQuestionRef.current
      })
      if (event.code === 'AI_KEY_MISSING') refreshStatus()
    },
    [projectId, refreshStatus]
  )

  useEffect(() => {
    const api = window.api.dashboard
    const offs = [
      api.onProjectChatChunk(onChunk),
      api.onProjectChatDone(onDone),
      api.onProjectChatError(onError)
    ]
    return () => offs.forEach((off) => off())
  }, [onChunk, onDone, onError])

  // ---- real-time xomni panel synchronization ----------------------------
  useEffect(() => {
    const unsub = subscribeXomniSync((event) => {
      if (event.projectId !== projectId) return
      if (event.type === 'user-message' && event.payload) {
        const msg = event.payload as DisplayChatMessage
        setMessages((prev) => {
          const exists = prev.some(
            (m) =>
              m.id === msg.id ||
              (m.content.trim() === msg.content.trim() &&
                m.role === 'user' &&
                Math.abs(new Date(m.atIso).getTime() - new Date(msg.atIso).getTime()) < 4000)
          )
          if (exists) return prev
          return [...prev, msg]
        })
        stickRef.current = true
        scrollToBottom(true)
      } else if (event.type === 'clear-chat') {
        setMessages([])
        setStreamText('')
        setFailure(null)
      }
    })
    return () => unsub()
  }, [projectId, scrollToBottom])

  // ---- A2A (Agent-to-Agent) Child Presence & Incoming Task Bus ----------
  useA2AAgentBus({
    mode,
    socialSource,
    activeChannelId,
    projectId,
    platformName,
    setMessages,
    stickRef,
    scrollToBottom
  })

  // ---- scrolling --------------------------------------------------------
  useEffect(() => {
    if (!stickRef.current) return
    scrollToBottom(!streaming)
  }, [messages, streamText, streaming, scrollToBottom])

  useEffect(() => {
    const element = composerRef.current
    if (!element) return
    if (!draft.trim()) {
      element.style.height = '40px'
      element.style.overflowY = 'hidden'
      return
    }
    element.style.height = 'auto'
    const newHeight = Math.min(Math.max(element.scrollHeight, 40), 120)
    element.style.height = `${newHeight}px`
    element.style.overflowY = element.scrollHeight > 120 ? 'auto' : 'hidden'
  }, [draft])

  useEffect(() => {
    if (!initialQuestion) return
    pendingInitialRef.current = initialQuestion
    onConsumeInitial?.()
    requestAnimationFrame(() => {
      composerRef.current?.focus()
      composerRef.current?.select()
    })
  }, [initialQuestion, onConsumeInitial])

  // ---- sending ----------------------------------------------------------
  const send = useCallback(
    async (textOverride?: string): Promise<void> => {
      const text = (textOverride ?? draft).trim()
      if (!text || streaming || keyMissing) return
      if (text.toLowerCase() === '/clear') {
        setDraft('')
        void clearChat()
        return
      }

      lastQuestionRef.current = text
      setDraft('')
      setFailure(null)
      setNotice(null)
      setStreamText('')
      setStopping(false)
      stickRef.current = true

      const userMsg: DisplayChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        authorName: 'You',
        content: text,
        atIso: new Date().toISOString()
      }
      setMessages((previous) => [...previous, userMsg])
      emitXomniSync({
        projectId,
        channelId: activeChannelId ?? undefined,
        sourceId: socialSource?.id,
        type: 'user-message',
        payload: userMsg
      })

      // Check for A2A delegation in Xomni mode:
      if (mode !== 'social') {
        const atMatch = text.match(/@(slack|teams|whatsapp)\b/i)
        if (atMatch) {
          const targetAgent = atMatch[1].toLowerCase() as 'slack' | 'teams' | 'whatsapp'
          if (isAgentOnline(targetAgent)) {
            // Child agent is online! Delegate via A2A protocol.
            const colonIdx = text.indexOf(':')
            const header = colonIdx > 0 ? text.slice(0, colonIdx) : text
            const payload = colonIdx > 0 ? text.slice(colonIdx + 1).trim() : ''
            const chanMatch =
              header.match(/#([a-zA-Z0-9_\s-]+?)(?=\s+(?:\/(?:send|ai-ans|ai-answer|post)|\/|:|$))/i) ||
              header.match(/#([a-zA-Z0-9_-]+)/)
            const targetChan = chanMatch ? chanMatch[1].trim() : undefined
            const isAiAns = /\b(?:\/ai-ans|\/ai-answer|ai-ans)\b/i.test(header)
            const cmd = isAiAns ? 'ai-ans' : 'send'

            const taskId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
            const taskEvent: A2ATaskEvent = {
              taskId,
              fromAgent: 'xomni',
              toAgent: targetAgent,
              projectId,
              platform: targetAgent,
              channel: targetChan,
              command: cmd,
              text: payload,
              createdAt: new Date().toISOString()
            }

            const dispatchMsg: DisplayChatMessage = {
              id: `a2a-dispatch-${taskId}`,
              role: 'assistant',
              authorName: 'Xomni Supervisor',
              atIso: taskEvent.createdAt,
              content: '',
              a2aTask: taskEvent
            }
            setMessages((prev) => [...prev, dispatchMsg])
            void window.api.dashboard?.recordChatMessage?.({
              projectId,
              message: {
                role: 'assistant',
                content: '',
                atIso: taskEvent.createdAt,
                a2aTask: taskEvent
              }
            })

            const unsub = subscribeA2AResult(taskId, (resultEvent) => {
              const resMsg: DisplayChatMessage = {
                id: `a2a-res-${taskId}`,
                role: 'assistant',
                authorName: `${targetAgent.charAt(0).toUpperCase() + targetAgent.slice(1)} Agent`,
                atIso: resultEvent.completedAt,
                content: '',
                a2aResult: resultEvent
              }
              setMessages((prev) => [...prev, resMsg])
              void window.api.dashboard?.recordChatMessage?.({
                projectId,
                message: {
                  role: 'assistant',
                  content: '',
                  atIso: resultEvent.completedAt,
                  a2aResult: resultEvent
                }
              })
              unsub()
            })

            emitA2ATask(taskEvent)
            return
          }
        }
      }

      // Standard direct dispatch via backend projectChat
      setStreaming(true)
      try {
        const payload: DashboardProjectChatPayload = {
          projectId,
          message: text,
          channelId: activeChannelId ?? undefined,
          sourceId: socialSource?.id
        }
        const result = await window.api.dashboard.projectChat(payload)
        if (!result.ok) {
          setStreaming(false)
          setMessages((previous) => dropOptimisticUser(previous, text))
          setFailure({
            message: result.error,
            retryable: retryableCode(result.code),
            mode: 'append',
            question: text
          })
          if (result.code === 'AI_KEY_MISSING') refreshStatus()
          return
        }
        if (completedRef.current.has(result.runId)) {
          runIdRef.current = null
          setStreaming(false)
          return
        }
        runIdRef.current = result.runId
      } catch (err) {
        setStreaming(false)
        setMessages((previous) => dropOptimisticUser(previous, text))
        setFailure({
          message: err instanceof Error ? err.message : 'Chat failed. Try again in a moment.',
          retryable: true,
          mode: 'append',
          question: text
        })
      }
    },
    [draft, streaming, keyMissing, projectId, activeChannelId, socialSource?.id, mode, refreshStatus]
  )

  useEffect(() => {
    const question = pendingInitialRef.current
    if (!question || status === null) return
    pendingInitialRef.current = null
    if (!status.hasKey) return
    void send(question)
  }, [status, send])

  const stop = useCallback(async (): Promise<void> => {
    if (!streaming) return
    setStopping(true)
    try {
      const result = await window.api.dashboard.cancelProjectChat({
        projectId,
        runId: runIdRef.current ?? undefined,
        channelId: activeChannelId ?? undefined,
        sourceId: socialSource?.id
      })
      if (!result.ok) {
        setStopping(false)
        setStreaming(false)
        setStreamText('')
        void loadChannelAndChatHistory()
      }
    } catch {
      setStopping(false)
    }
  }, [streaming, projectId, activeChannelId, socialSource?.id, loadChannelAndChatHistory])

  const retry = useCallback(async (): Promise<void> => {
    if (!failure || !failure.retryable || failure.mode === 'none' || streaming) return
    const { question, mode: retryMode } = failure
    lastQuestionRef.current = question
    setFailure(null)
    setNotice(null)
    setStreamText('')
    setStopping(false)
    setStreaming(true)
    stickRef.current = true
    if (retryMode === 'append') {
      setMessages((previous) => [
        ...previous,
        {
          id: `retry-${Date.now()}`,
          role: 'user',
          authorName: 'You',
          content: question,
          atIso: new Date().toISOString()
        }
      ])
    }
    try {
      const payload: DashboardProjectChatPayload = {
        projectId,
        message: question,
        channelId: activeChannelId ?? undefined,
        sourceId: socialSource?.id,
        retry: retryMode === 'retry'
      }
      const result = await window.api.dashboard.projectChat(payload)
      if (!result.ok) {
        setStreaming(false)
        if (retryMode === 'append')
          setMessages((previous) => dropOptimisticUser(previous, question))
        setFailure({
          message: result.error,
          retryable: retryableCode(result.code),
          mode: 'append',
          question
        })
        return
      }
      if (completedRef.current.has(result.runId)) {
        runIdRef.current = null
        setStreaming(false)
        return
      }
      runIdRef.current = result.runId
    } catch (err) {
      setStreaming(false)
      setFailure({
        message: err instanceof Error ? err.message : 'Chat failed. Try again in a moment.',
        retryable: true,
        mode: 'append',
        question
      })
    }
  }, [failure, streaming, projectId, activeChannelId, socialSource?.id])

  const clearChat = useCallback(async (): Promise<void> => {
    if (streaming) return
    setConfirmClear(false)
    const query = activeChannelId
      ? { projectId, channelId: activeChannelId, sourceId: socialSource?.id }
      : mode === 'social' && socialSource?.id
        ? { projectId, sourceId: socialSource.id }
        : projectId
    try {
      await window.api.dashboard.clearProjectChat(query)
      setMessages([])
      setFailure(null)
      setNotice(null)
      setStreamText('')
      stickRef.current = true
      emitXomniSync({
        projectId,
        channelId: activeChannelId ?? undefined,
        sourceId: socialSource?.id,
        type: 'clear-chat'
      })
    } catch {
      setFailure({
        message: 'Could not clear this conversation. Try again in a moment.',
        retryable: true,
        mode: 'none',
        question: ''
      })
    }
  }, [streaming, projectId, activeChannelId, socialSource?.id, mode])

  const applySuggestion = useCallback(
    (text: string): void => {
      if (keyMissing) {
        onOpenSettings?.()
        return
      }
      setDraft(text)
      requestAnimationFrame(() => composerRef.current?.focus())
    },
    [keyMissing, onOpenSettings]
  )

  const copyMessage = useCallback(async (key: string, text: string): Promise<void> => {
    const ok = await copyText(text)
    if (!ok) return
    setCopiedKey(key)
    window.setTimeout(() => setCopiedKey((current) => (current === key ? null : current)), 1400)
  }, [])

  const handleComposerKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
      if (event.key !== 'Enter' || event.shiftKey) return
      if (composingRef.current || event.nativeEvent.isComposing) return

      if (autocompleteTrigger !== null || justSelectedRef.current) {
        event.preventDefault()
        return
      }

      event.preventDefault()
      const directText = extractDirectSendText(draft)
      if (activeChannel && directText) {
        void sendDirectPlatformReply(directText)
      } else if (activeChannel && !isSlashCommandOrExplicitDispatch(draft)) {
        void sendDirectPlatformReply()
      } else {
        void send()
      }
    },
    [autocompleteTrigger, activeChannel, draft, sendDirectPlatformReply, send]
  )

  if (mode === 'agentwork') {
    return (
      <div className="ws-agent-empty">
        <p className="ws-agent-empty-title">AgentWork is not connected yet</p>
        <p className="ws-agent-empty-hint">Add the AgentWork MCP server in Settings.</p>
      </div>
    )
  }

  const liveMessage = failure
    ? 'Chat error'
    : streaming
      ? streamText
        ? 'Answer streaming'
        : 'Thinking'
      : stopping
        ? 'Stopping'
        : ''

  const activeChanDisplay = activeChannel ? formatChannelDisplayName(activeChannel) : null

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}>
      {mode === 'social' && socialSource && (
        <SocialChannelSidebar
          source={socialSource}
          activeChannelId={activeChannelId}
          onSelectChannel={(chId) => setActiveChannelId(chId)}
          defaultCollapsed={isSplitMode}
        />
      )}
      <section
        className={`chat-panel${isSplitMode ? ' is-compact' : ''}`}
        style={{ flex: 1, minWidth: 0, height: '100%' }}
        aria-label={`Chat with ${projectName}`}
      >
        <ChatHead
          projectName={projectName}
          mode={mode}
          socialSource={socialSource}
          sources={sources}
          isSplitMode={isSplitMode}
          activeChanDisplay={activeChanDisplay}
          activeChannel={activeChannel}
          onBack={onBack}
          onOpenLiveEmbed={onOpenLiveEmbed}
          status={status}
          keyMissing={keyMissing}
          openModelSettings={openModelSettings}
          messagesCount={messages.length}
          confirmClear={confirmClear}
          setConfirmClear={setConfirmClear}
          clearChat={() => void clearChat()}
          streaming={streaming}
          onOpenFull={onOpenFull}
          onToggleSidebar={onToggleSidebar}
        />

        <ChatLogView
          loadingHistory={loadingHistory}
          messages={messages}
          streaming={streaming}
          streamText={streamText}
          activeChanDisplay={activeChanDisplay}
          projectName={projectName}
          keyMissing={keyMissing}
          platformName={platformName}
          applySuggestion={applySuggestion}
          copiedKey={copiedKey}
          copyMessage={(key, text) => void copyMessage(key, text)}
          onOpenSource={onOpenSource}
          onOpenControl={
            onOpenControl
              ? () => onOpenControl(currentSource?.id)
              : undefined
          }
          sources={sources}
          scrollRef={scrollRef}
          handleScroll={handleScroll}
          showJump={showJump}
          jumpToLatest={jumpToLatest}
          notice={notice}
        />

        {failure ? (
          <div className="chat-error" role="alert">
            <span>{failure.message}</span>
            {failure.retryable && failure.mode !== 'none' && !streaming ? (
              <button type="button" onClick={() => void retry()}>
                Retry
              </button>
            ) : null}
          </div>
        ) : null}

        <ChatComposerBar
          mode={mode}
          socialSource={socialSource}
          sources={sources}
          activeChannel={activeChannel}
          activeChanDisplay={activeChanDisplay}
          masterPolicy={masterPolicy}
          masterPersona={masterPersona}
          onUpdatePolicy={(p) => void handleUpdatePolicy(p)}
          onUpdatePersona={(p) => void handleUpdatePersona(p)}
          draft={draft}
          composerRef={composerRef}
          composingRef={composingRef}
          autocompleteTrigger={autocompleteTrigger}
          setAutocompleteTrigger={setAutocompleteTrigger}
          autocompleteQuery={autocompleteQuery}
          allAvailableChannels={allAvailableChannels}
          onSelectAutocomplete={handleSelectAutocomplete}
          onDraftChange={handleDraftChange}
          onComposerKeyDown={handleComposerKeyDown}
          keyMissing={keyMissing}
          streaming={streaming}
          sendingReply={sendingReply}
          stopping={stopping}
          onStop={() => void stop()}
          onSend={() => void send()}
          onSendDirectPlatformReply={(override) => void sendDirectPlatformReply(override)}
          platformName={platformName}
          liveMessage={liveMessage}
        />
      </section>
    </div>
  )
}
