import { useCallback, useEffect, useState } from 'react'
import { readingTimeMs, type QuoteItem } from './start-quotes'

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

/**
 * Which quote the New Tab shows. Starts on a random one; next / previous / jump wrap around; every
 * quote is shown in turn (auto-advance, about one reading time each) unless the user pauses it,
 * hovers or focuses the card, or prefers reduced motion. Any manual move restarts the timer.
 */
export function useQuoteRotation(quotes: QuoteItem[]): {
  index: number
  quote: QuoteItem
  count: number
  next: () => void
  prev: () => void
  goTo: (index: number) => void
  auto: boolean
  toggleAuto: () => void
  setHolding: (holding: boolean) => void
} {
  const count = quotes.length
  const [index, setIndex] = useState(() => Math.floor(Math.random() * count))
  const [auto, setAuto] = useState(() => !reducedMotion())
  const [holding, setHolding] = useState(false)

  const goTo = useCallback((i: number) => setIndex((((i % count) + count) % count)), [count])
  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count])
  const prev = useCallback(() => setIndex((i) => (i - 1 + count) % count), [count])

  useEffect(() => {
    if (!auto || holding) return undefined
    const timer = setTimeout(next, readingTimeMs(quotes[index].text))
    return () => clearTimeout(timer)
  }, [auto, holding, index, next, quotes])

  return {
    index,
    quote: quotes[index] ?? quotes[0],
    count,
    next,
    prev,
    goTo,
    auto,
    toggleAuto: () => setAuto((a) => !a),
    setHolding
  }
}
