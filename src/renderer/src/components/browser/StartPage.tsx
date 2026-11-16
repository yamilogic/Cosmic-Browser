import React, { useEffect, useRef, useState } from 'react'
import appIcon from '../../assets/app-icon.png'
import { CORE_PRINCIPLE, PHILOSOPHY_QUOTES } from './start-quotes'
import { useQuoteRotation } from './use-quote-rotation'

interface StartPageProps {
  onNavigate: (url: string) => void
  onOpenCreateCard?: () => void
}

export const StartPage: React.FC<StartPageProps> = ({ onNavigate }) => {
  const [query, setQuery] = useState('')
  const rotation = useQuoteRotation(PHILOSOPHY_QUOTES)
  const quoteBodyRef = useRef<HTMLQuoteElement>(null)
  const { index: quoteIndex, quote: currentQuote } = rotation

  // a new quote always starts at its top (long quotes scroll inside the card)
  useEffect(() => {
    quoteBodyRef.current?.scrollTo?.({ top: 0 })
  }, [quoteIndex])

  const handleSearchSubmit = (e: React.FormEvent): void => {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return

    if (/^https?:\/\//i.test(trimmed) || /^[a-zA-Z0-9-]+\.[a-zA-Z0-9-]+/i.test(trimmed)) {
      onNavigate(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`)
    } else {
      onNavigate(`https://www.google.com/search?q=${encodeURIComponent(trimmed)}`)
    }
  }

  const handleQuoteKeys = (e: React.KeyboardEvent): void => {
    if (e.key === 'ArrowRight') rotation.next()
    else if (e.key === 'ArrowLeft') rotation.prev()
  }

  return (
    <div className="cosmic-start-page">
      {/* Official Application Logo */}
      <img
        src={appIcon}
        alt="Cosmic"
        className="cosmic-start-app-icon"
        data-testid="cosmic-start-app-icon"
      />

      {/* Simple, Pure Brand Title */}
      <h1 className="cosmic-start-title" data-testid="cosmic-start-title">
        Cosmic
      </h1>

      {/* Permanent Core Principle Motto */}
      <div className="cosmic-start-principle" data-testid="cosmic-start-principle">
        <span className="cosmic-start-principle-quote">“</span>
        <span className="cosmic-start-principle-text">{CORE_PRINCIPLE}</span>
        <span className="cosmic-start-principle-quote">”</span>
      </div>

      {/* Centered Minimal Google Search Box */}
      <form onSubmit={handleSearchSubmit} className="cosmic-start-search-box">
        <svg
          className="cosmic-icon-sm"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#8f8f9d"
          style={{ marginRight: '12px', flexShrink: 0 }}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          placeholder="Search with Google or enter web address"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="cosmic-omnibox-input"
          style={{
            fontSize: '14px',
            color: '#ffffff',
            outline: 'none',
            boxShadow: 'none',
            border: 'none',
            backgroundColor: 'transparent'
          }}
          autoFocus
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="cosmic-omnibox-clear"
            style={{ color: '#8f8f9d' }}
          >
            Clear
          </button>
        )}
      </form>

      {/* Philosophy Quotes Showcase: every quote is reachable (prev / next / dots / auto-advance) */}
      <div
        className="cosmic-start-quote-card"
        data-testid="cosmic-start-quote-card"
        role="region"
        aria-label="Perspectives"
        tabIndex={0}
        onKeyDown={handleQuoteKeys}
        onMouseEnter={() => rotation.setHolding(true)}
        onMouseLeave={() => rotation.setHolding(false)}
        onFocus={() => rotation.setHolding(true)}
        onBlur={() => rotation.setHolding(false)}
      >
        <div className="cosmic-start-quote-header">
          <div className="cosmic-start-quote-badge">
            <span className="cosmic-quote-badge-sparkle">✦</span>
            <span>Perspective</span>
            <span className="cosmic-quote-counter" data-testid="cosmic-quote-counter">
              ({quoteIndex + 1}/{rotation.count})
            </span>
          </div>
          <div className="cosmic-quote-controls">
            <button
              type="button"
              className="cosmic-quote-icon-btn"
              data-testid="cosmic-quote-prev-btn"
              onClick={rotation.prev}
              title="Previous perspective"
              aria-label="Previous quote"
            >
              ‹
            </button>
            <button
              type="button"
              className={`cosmic-quote-icon-btn${rotation.auto ? ' is-on' : ''}`}
              data-testid="cosmic-quote-auto-btn"
              onClick={rotation.toggleAuto}
              title={rotation.auto ? 'Auto-advance is on (pauses while you hover). Click to pause' : 'Auto-advance is off. Click to play'}
              aria-label={rotation.auto ? 'Pause automatic quotes' : 'Play automatic quotes'}
              aria-pressed={rotation.auto}
            >
              {rotation.auto ? '❚❚' : '▶'}
            </button>
            <button
              type="button"
              className="cosmic-start-quote-refresh-btn"
              data-testid="cosmic-quote-refresh-btn"
              onClick={rotation.next}
              title="Next perspective (refresh quote)"
              aria-label="Next quote"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Next Quote</span>
            </button>
          </div>
        </div>

        <blockquote ref={quoteBodyRef} className="cosmic-start-quote-text" data-testid="cosmic-quote-text">
          <div key={currentQuote.id} className="cosmic-quote-fade">
            {currentQuote.title && (
              <div className="cosmic-quote-title" data-testid="cosmic-quote-title">
                {currentQuote.title}
              </div>
            )}
            <span className="cosmic-quote-mark cosmic-quote-mark-open">“</span>
            <span className="cosmic-quote-body">{currentQuote.text}</span>
            <span className="cosmic-quote-mark cosmic-quote-mark-close">”</span>
          </div>
        </blockquote>

        <div className="cosmic-quote-dots" role="group" aria-label="Choose a perspective">
          {PHILOSOPHY_QUOTES.map((q, i) => (
            <button
              key={q.id}
              type="button"
              className={`cosmic-quote-dot${i === quoteIndex ? ' is-active' : ''}`}
              data-testid={`cosmic-quote-dot-${i}`}
              onClick={() => rotation.goTo(i)}
              aria-label={`Quote ${i + 1}${q.title ? `: ${q.title}` : ''}`}
              aria-current={i === quoteIndex ? 'true' : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
