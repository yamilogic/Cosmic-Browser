import React from 'react'
import type {
  AutoReplyPersona,
  AutoReplyPolicy,
  ProjectSource,
  ProjectSourceChannel
} from '../../../../../shared/dashboard-contract'
import ComposerAutocompletePopover, { AutocompleteItem } from '../ComposerAutocompletePopover'
import { extractDirectSendText, isSlashCommandOrExplicitDispatch } from './chat-helpers'

export interface ChatComposerBarProps {
  mode: string
  socialSource?: ProjectSource | null
  sources?: ProjectSource[]
  activeChannel: ProjectSourceChannel | null
  activeChanDisplay: { symbol: string; cleanName: string; fullName: string; isDm: boolean } | null
  masterPolicy: AutoReplyPolicy
  masterPersona: AutoReplyPersona
  onUpdatePolicy: (policy: AutoReplyPolicy) => void
  onUpdatePersona: (persona: AutoReplyPersona) => void
  draft: string
  composerRef: React.RefObject<HTMLTextAreaElement | null>
  composingRef: React.MutableRefObject<boolean>
  autocompleteTrigger: '@' | '#' | '/' | null
  setAutocompleteTrigger: (trigger: '@' | '#' | '/' | null) => void
  autocompleteQuery: string
  allAvailableChannels: (ProjectSourceChannel & { platform?: string; workspaceName?: string })[]
  onSelectAutocomplete: (item: AutocompleteItem) => void
  onDraftChange: (text: string) => void
  onComposerKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void
  keyMissing: boolean
  streaming: boolean
  sendingReply: boolean
  stopping: boolean
  onStop: () => void
  onSend: () => void
  onSendDirectPlatformReply: (textOverride?: string) => void
  platformName: string
  liveMessage: string
}

export const ChatComposerBar: React.FC<ChatComposerBarProps> = ({
  mode,
  socialSource,
  sources,
  activeChannel,
  activeChanDisplay,
  masterPolicy,
  masterPersona,
  onUpdatePolicy,
  onUpdatePersona,
  draft,
  composerRef,
  composingRef,
  autocompleteTrigger,
  setAutocompleteTrigger,
  autocompleteQuery,
  allAvailableChannels,
  onSelectAutocomplete,
  onDraftChange,
  onComposerKeyDown,
  keyMissing,
  streaming,
  sendingReply,
  stopping,
  onStop,
  onSend,
  onSendDirectPlatformReply,
  platformName,
  liveMessage
}) => {
  const canSend =
    !streaming &&
    !sendingReply &&
    draft.trim().length > 0 &&
    (activeChannel ? true : !keyMissing)

  return (
    <>
      {mode === 'project' || socialSource || activeChannel ? (
        <div
          className="chat-composer-mode-bar"
          style={{ justifyContent: 'flex-end', padding: '4px 10px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 650 }}>Auto-Reply:</span>
              <select
                aria-label="Auto-Reply Policy"
                value={
                  mode === 'project'
                    ? masterPolicy
                    : activeChannel?.autoReplyPolicy || (activeChannel?.autoReply ? 'mention_dm' : 'disabled')
                }
                onChange={(e) => onUpdatePolicy(e.target.value as AutoReplyPolicy)}
                style={{
                  background: 'rgba(255, 255, 255, 0.07)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  borderRadius: 4,
                  color: '#cbd5e1',
                  fontSize: 10,
                  fontWeight: 600,
                  padding: '2px 6px',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                <option value="disabled" style={{ background: '#0f172a', color: '#94a3b8' }}>🛑 No Auto-Reply</option>
                <option value="all" style={{ background: '#0f172a', color: '#4ade80' }}>⚡ Reply to All</option>
                <option value="needs_reply" style={{ background: '#0f172a', color: '#60a5fa' }}>🧠 Smart Needs-Reply</option>
                <option value="task_only" style={{ background: '#0f172a', color: '#f59e0b' }}>📋 Task &amp; Project Only</option>
                <option value="mention_dm" style={{ background: '#0f172a', color: '#c084fc' }}>👤 Mention &amp; DM Only</option>
                <option value="draft_only" style={{ background: '#0f172a', color: '#f43f5e' }}>📝 Draft Approval Mode</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 650 }}>Tone:</span>
              <select
                aria-label="AI Response Persona"
                value={
                  mode === 'project'
                    ? masterPersona
                    : activeChannel?.autoReplyPersona || 'professional'
                }
                onChange={(e) => onUpdatePersona(e.target.value as AutoReplyPersona)}
                style={{
                  background: 'rgba(255, 255, 255, 0.07)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  borderRadius: 4,
                  color: '#cbd5e1',
                  fontSize: 10,
                  fontWeight: 600,
                  padding: '2px 6px',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                <option value="professional" style={{ background: '#0f172a', color: '#e2e8f0' }}>👔 Professional</option>
                <option value="friendly" style={{ background: '#0f172a', color: '#86efac' }}>😊 Friendly &amp; Warm</option>
                <option value="concise" style={{ background: '#0f172a', color: '#93c5fd' }}>⚡ Direct &amp; Concise</option>
                <option value="empathetic" style={{ background: '#0f172a', color: '#fbcfe8' }}>🤝 Empathetic ("Good Person")</option>
                <option value="technical" style={{ background: '#0f172a', color: '#fde047' }}>🛠️ Technical &amp; Detailed</option>
                <option value="executive" style={{ background: '#0f172a', color: '#c084fc' }}>📊 Executive Summary</option>
              </select>
            </div>
          </div>
        </div>
      ) : null}

      <form
        className="chat-composer"
        onSubmit={(event) => {
          event.preventDefault()
          const directText = extractDirectSendText(draft)
          if (activeChannel && directText) {
            onSendDirectPlatformReply(directText)
          } else if (activeChannel && !isSlashCommandOrExplicitDispatch(draft)) {
            onSendDirectPlatformReply()
          } else {
            onSend()
          }
        }}
      >
        <div style={{ position: 'relative', width: '100%', flex: 1, display: 'flex' }}>
          <ComposerAutocompletePopover
            trigger={autocompleteTrigger}
            query={autocompleteQuery}
            sources={sources || (socialSource ? [socialSource] : [])}
            channels={allAvailableChannels}
            isScoped={mode === 'social'}
            onSelect={onSelectAutocomplete}
            onClose={() => setAutocompleteTrigger(null)}
          />
          <textarea
            ref={composerRef as React.RefObject<HTMLTextAreaElement>}
            value={draft}
            rows={1}
            aria-label="Ask about this project"
            placeholder={
              activeChanDisplay
                ? `Message ${activeChanDisplay.fullName} directly on ${platformName} (type @ for accounts, # for channels, / for commands)…`
                : keyMissing
                  ? 'Add an AI key to start chatting'
                  : 'Ask about this project (type @ for accounts, # for channels, / for commands)…'
            }
            disabled={streaming || sendingReply || (!activeChannel && keyMissing)}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={onComposerKeyDown}
            onCompositionStart={() => {
              composingRef.current = true
            }}
            onCompositionEnd={() => {
              composingRef.current = false
            }}
          />
        </div>
        {streaming ? (
          <button
            type="button"
            className="chat-send is-stop"
            onClick={onStop}
            disabled={stopping}
          >
            {stopping ? 'Stopping…' : 'Stop'}
          </button>
        ) : (
          <button type="submit" className="chat-send" disabled={!canSend}>
            {sendingReply ? 'Sending…' : 'Send'}
          </button>
        )}
      </form>
      <p className="chat-visually-hidden" role="status" aria-live="polite">
        {liveMessage}
      </p>
    </>
  )
}
