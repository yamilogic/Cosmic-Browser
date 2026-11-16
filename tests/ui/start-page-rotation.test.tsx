// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StartPage } from '../../src/renderer/src/components/browser/StartPage'
import { PHILOSOPHY_QUOTES, readingTimeMs } from '../../src/renderer/src/components/browser/start-quotes'
import { useQuoteRotation } from '../../src/renderer/src/components/browser/use-quote-rotation'

/**
 * New Tab: every quote can be reached and read in full — previous / next / dots / keyboard, and an
 * auto-advance that gives each quote about its reading time, pauses on hover or focus, and can be
 * paused with a button.
 */
describe('readingTimeMs', () => {
  it('is never below 12 s, grows with length and is capped at 90 s', () => {
    expect(readingTimeMs('short')).toBe(12_000)
    expect(readingTimeMs('word '.repeat(100))).toBeGreaterThan(readingTimeMs('word '.repeat(60)))
    expect(readingTimeMs('word '.repeat(5000))).toBe(90_000)
  })
})

describe('useQuoteRotation', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0) // start on quote 0
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('next / prev / goTo wrap around', () => {
    const { result } = renderHook(() => useQuoteRotation(PHILOSOPHY_QUOTES))
    expect(result.current.index).toBe(0)
    act(() => result.current.prev())
    expect(result.current.index).toBe(PHILOSOPHY_QUOTES.length - 1)
    act(() => result.current.next())
    expect(result.current.index).toBe(0)
    act(() => result.current.goTo(3))
    expect(result.current.index).toBe(3)
    act(() => result.current.goTo(-1))
    expect(result.current.index).toBe(PHILOSOPHY_QUOTES.length - 1)
  })

  it('auto-advances after the reading time of the current quote', () => {
    const { result } = renderHook(() => useQuoteRotation(PHILOSOPHY_QUOTES))
    act(() => { vi.advanceTimersByTime(readingTimeMs(PHILOSOPHY_QUOTES[0].text) - 1) })
    expect(result.current.index).toBe(0)
    act(() => { vi.advanceTimersByTime(2) })
    expect(result.current.index).toBe(1)
  })

  it('does not advance while the user holds (hover / focus) or after pausing', () => {
    const { result } = renderHook(() => useQuoteRotation(PHILOSOPHY_QUOTES))
    act(() => result.current.setHolding(true))
    act(() => { vi.advanceTimersByTime(200_000) })
    expect(result.current.index).toBe(0)
    act(() => result.current.setHolding(false))
    act(() => result.current.toggleAuto())
    act(() => { vi.advanceTimersByTime(200_000) })
    expect(result.current.index).toBe(0)
  })

  it('a manual move restarts the timer (no double skip)', () => {
    const { result } = renderHook(() => useQuoteRotation(PHILOSOPHY_QUOTES))
    act(() => { vi.advanceTimersByTime(readingTimeMs(PHILOSOPHY_QUOTES[0].text) - 500) })
    act(() => result.current.next())
    act(() => { vi.advanceTimersByTime(1000) })
    expect(result.current.index).toBe(1)
  })
})

describe('StartPage quote controls', () => {
  beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0))
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('shows one dot per quote and jumps to the clicked one', () => {
    render(<StartPage onNavigate={vi.fn()} />)
    for (let i = 0; i < PHILOSOPHY_QUOTES.length; i++) expect(screen.getByTestId(`cosmic-quote-dot-${i}`)).toBeTruthy()
    fireEvent.click(screen.getByTestId('cosmic-quote-dot-4'))
    expect(screen.getByTestId('cosmic-quote-counter').textContent).toBe(`(5/${PHILOSOPHY_QUOTES.length})`)
    expect(screen.getByTestId('cosmic-quote-dot-4').getAttribute('aria-current')).toBe('true')
    expect(screen.getByTestId('cosmic-quote-title').textContent).toBe('An Old Story')
  })

  it('previous button and the arrow keys move between quotes', () => {
    render(<StartPage onNavigate={vi.fn()} />)
    fireEvent.click(screen.getByTestId('cosmic-quote-prev-btn'))
    expect(screen.getByTestId('cosmic-quote-counter').textContent).toBe(`(${PHILOSOPHY_QUOTES.length}/${PHILOSOPHY_QUOTES.length})`)
    const card = screen.getByTestId('cosmic-start-quote-card')
    fireEvent.keyDown(card, { key: 'ArrowRight' })
    expect(screen.getByTestId('cosmic-quote-counter').textContent).toBe(`(1/${PHILOSOPHY_QUOTES.length})`)
    fireEvent.keyDown(card, { key: 'ArrowLeft' })
    expect(screen.getByTestId('cosmic-quote-counter').textContent).toBe(`(${PHILOSOPHY_QUOTES.length}/${PHILOSOPHY_QUOTES.length})`)
  })

  it('the play/pause button toggles auto-advance', () => {
    render(<StartPage onNavigate={vi.fn()} />)
    const btn = screen.getByTestId('cosmic-quote-auto-btn')
    expect(btn.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(btn)
    expect(btn.getAttribute('aria-pressed')).toBe('false')
  })

  it('the quote text element stays the same node across quotes (long quotes scroll inside it)', () => {
    render(<StartPage onNavigate={vi.fn()} />)
    const node = screen.getByTestId('cosmic-quote-text')
    fireEvent.click(screen.getByTestId('cosmic-quote-refresh-btn'))
    expect(screen.getByTestId('cosmic-quote-text')).toBe(node)
  })
})
