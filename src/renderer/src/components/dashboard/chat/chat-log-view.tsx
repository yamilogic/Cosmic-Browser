import React from 'react'
import type {
  DashboardProjectChatSourceRef,
  ProjectSource
} from '../../../../../shared/dashboard-contract'
import { ActionCard } from './chat-action-cards'
import { parseActionCard } from './chat-helpers'
import { ChatMessageItem, DisplayChatMessage } from './chat-message-item'
import ChatMarkdown from '../ChatMarkdown'

const SUGGESTIONS = [
  'What changed this week?',
  'What is the client waiting on?',
  'Any blockers or risks?',
  'Summarise the latest decisions.'
]

export interface ChatLogViewProps {
  loadingHistory: boolean
  messages: DisplayChatMessage[]
  streaming: boolean
  streamText: string
  activeChanDisplay: { symbol: string; cleanName: string; fullName: string; isDm: boolean } | null
  projectName: string
  keyMissing: boolean
  platformName: string
  applySuggestion: (suggestion: string) => void
  copiedKey: string | null
  copyMessage: (key: string, text: string) => void
  onOpenSource?: (ref: DashboardProjectChatSourceRef) => void
  onOpenControl?: () => void
  sources?: ProjectSource[]
  scrollRef: React.RefObject<HTMLDivElement | null>
  handleScroll: () => void
  showJump: boolean
  jumpToLatest: () => void
  notice: string | null
}

export const ChatLogView: React.FC<ChatLogViewProps> = ({
  loadingHistory,
  messages,
  streaming,
  streamText,
  activeChanDisplay,
  projectName,
  keyMissing,
  platformName,
  applySuggestion,
  copiedKey,
  copyMessage,
  onOpenSource,
  onOpenControl,
  sources,
  scrollRef,
  handleScroll,
  showJump,
  jumpToLatest,
  notice
}) => {
  return (
    <div className="chat-body">
      <div
        className="chat-log"
        ref={scrollRef as React.RefObject<HTMLDivElement>}
        onScroll={handleScroll}
        role="log"
        aria-label="Conversation"
      >
        {loadingHistory ? <p className="chat-muted">Loading conversation…</p> : null}

        {!loadingHistory && messages.length === 0 && !streaming ? (
          <div className="chat-empty">
            <p className="chat-empty-title">
              {activeChanDisplay
                ? `Conversation in ${activeChanDisplay.fullName}`
                : `Ask about ${projectName}`}
            </p>
            <p className="chat-empty-hint">
              {activeChanDisplay
                ? 'No stored messages for this channel yet. Type a message below to start the conversation!'
                : keyMissing
                  ? 'Add an AI key in Settings, then ask what the client needs, what changed, or what is blocked.'
                  : `I answer from this project’s ${platformName} history and the state this card has already derived. Nothing is posted to ${platformName}.`}
            </p>
            <div className="chat-suggestions">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  type="button"
                  className="chat-suggestion"
                  key={suggestion}
                  onClick={() => applySuggestion(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((message, index) => (
          <ChatMessageItem
            key={message.id || `${index}-${message.atIso}`}
            message={message}
            index={index}
            platformName={platformName}
            copiedKey={copiedKey}
            onCopy={copyMessage}
            onOpenSource={onOpenSource}
            onOpenControl={onOpenControl}
            sources={sources}
          />
        ))}

        {streaming ? (
          <div className="chat-msg is-assistant" aria-live="off">
            <div className="chat-msg-meta">
              <span>Cosmic</span>
            </div>
            <div className="chat-bubble">
              {streamText ? (
                (() => {
                  const { cleanContent, card, rawAction } = parseActionCard(streamText)
                  return (
                    <>
                      {rawAction ? (
                        <details
                          style={{
                            margin: '0 0 8px',
                            padding: '4px 8px',
                            borderRadius: 6,
                            background: 'rgba(255, 255, 255, 0.04)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            fontSize: 11,
                            color: '#94a3b8'
                          }}
                        >
                          <summary
                            style={{
                              cursor: 'pointer',
                              fontWeight: 600,
                              color: '#a5b4fc',
                              outline: 'none',
                              userSelect: 'none'
                            }}
                          >
                            ⚡ Action: {rawAction.action || 'dispatched'} (expand details)
                          </summary>
                          <pre
                            style={{
                              margin: '6px 0 2px',
                              fontSize: 10,
                              overflowX: 'auto',
                              color: '#cbd5e1'
                            }}
                          >
                            {JSON.stringify(rawAction, null, 2)}
                          </pre>
                        </details>
                      ) : null}
                      {cleanContent ? <ChatMarkdown text={cleanContent} /> : null}
                      {card ? <ActionCard card={card} onOpenControl={onOpenControl} /> : null}
                    </>
                  )
                })()
              ) : (
                <span className="chat-thinking" aria-label="Thinking">
                  <span className="chat-dot" />
                  <span className="chat-dot" />
                  <span className="chat-dot" />
                </span>
              )}
            </div>
          </div>
        ) : null}

        {notice ? <p className="chat-notice">{notice}</p> : null}
      </div>

      {showJump ? (
        <button type="button" className="chat-jump" onClick={jumpToLatest}>
          Jump to latest
        </button>
      ) : null}
    </div>
  )
}
