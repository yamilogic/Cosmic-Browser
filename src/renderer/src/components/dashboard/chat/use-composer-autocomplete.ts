import React, { useCallback, useRef, useState } from 'react'
import type { AutocompleteItem } from '../ComposerAutocompletePopover'

export interface UseComposerAutocompleteReturn {
  autocompleteTrigger: '@' | '#' | '/' | null
  setAutocompleteTrigger: React.Dispatch<React.SetStateAction<'@' | '#' | '/' | null>>
  autocompleteQuery: string
  triggerPos: number
  justSelectedRef: React.MutableRefObject<boolean>
  handleDraftChange: (
    text: string,
    textarea: HTMLTextAreaElement | null,
    setDraft: (t: string) => void
  ) => void
  handleSelectAutocomplete: (
    item: AutocompleteItem,
    textarea: HTMLTextAreaElement | null,
    draft: string,
    setDraft: (t: string) => void
  ) => void
  closeAutocomplete: () => void
}

export function useComposerAutocomplete(): UseComposerAutocompleteReturn {
  const [autocompleteTrigger, setAutocompleteTrigger] = useState<'@' | '#' | '/' | null>(null)
  const [autocompleteQuery, setAutocompleteQuery] = useState<string>('')
  const [triggerPos, setTriggerPos] = useState<number>(-1)
  const justSelectedRef = useRef<boolean>(false)

  const handleDraftChange = useCallback(
    (text: string, textarea: HTMLTextAreaElement | null, setDraft: (t: string) => void) => {
      setDraft(text)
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
    },
    []
  )

  const handleSelectAutocomplete = useCallback(
    (
      item: AutocompleteItem,
      textarea: HTMLTextAreaElement | null,
      draft: string,
      setDraft: (t: string) => void
    ) => {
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
    [triggerPos]
  )

  const closeAutocomplete = useCallback(() => {
    setAutocompleteTrigger(null)
    setAutocompleteQuery('')
    setTriggerPos(-1)
  }, [])

  return {
    autocompleteTrigger,
    setAutocompleteTrigger,
    autocompleteQuery,
    triggerPos,
    justSelectedRef,
    handleDraftChange,
    handleSelectAutocomplete,
    closeAutocomplete
  }
}
