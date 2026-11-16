import React, { useState } from 'react'
import appIcon from '../../assets/app-icon.png'

interface StartPageProps {
  onNavigate: (url: string) => void
  onOpenCreateCard?: () => void
}

const CORE_PRINCIPLE = 'I do have a principle: being true to myself.'

interface QuoteItem {
  id: string
  title?: string
  text: string
}

const PHILOSOPHY_QUOTES: QuoteItem[] = [
  {
    id: 'quote-1',
    text: "Why would insults matter to me? Insults are insults — what could they do? A superficial person would be angry due to curses and would be happy due to praises. These are just bystanders' ways of looking at you. Those who live according to others' points of view are really pitiful. They are just pawns, merely restrained dogs."
  },
  {
    id: 'quote-2',
    text: 'Superficial people are bound by their limited understanding and external validation, whereas what stalls success is mindset, not talent.'
  },
  {
    id: 'quote-3',
    text: "Instead of calling people bad or wrong or evil, what if you saw them for what they really are — limited? A person can only act from the level of consciousness they stand on. They cannot reach higher than their awareness allows. When you begin to see this, judgment fails. Their cruelty no longer feels personal. Their words no longer pierce the same way. You realise they are only reflecting the walls of their own mind. And here is the truth: the more your consciousness expands, the less fault you find in others. Forgiveness does not mean they were right — it means you refuse to chain yourself to their limits. That's real freedom. Not to excuse, not to forget — to see through. Nothing weakens you more than hate, and nothing elevates you more than understanding."
  },
  {
    id: 'quote-4',
    text: "People endlessly speculate about morality, but desire is often the hand guiding their decisions. Give them enough wealth, power, recognition, or affection, and watch how quickly their principles become flexible. The human heart can create a thousand excuses for what it has already decided to want."
  },
  {
    id: 'quote-5',
    title: 'An Old Story',
    text: `In the rabbit and the turtle story, they all cheered for the turtle because he won — because he crawled, but surely towards the finish line. And the rabbit? They mocked him. They said he was arrogant, that he slept, that he deserved to lose. But no one asked why he was late. Maybe he was hiding from a predator. Maybe he was caught in a trap. Maybe he faced a hundred unseen trials. While the turtle simply walked.

But none of them matter, because in this world only results matter. If the rabbit had reached the goal first, would anyone remember the turtle? Would anyone care how hard he tried? They say admire hard work more than talent, but when the curtain falls, they only remember who stood on the stage last.

Hard work, talent, persistence, cunning — these are not virtues. They are tools. And if you want to reach the summit, then you must use everything at your disposal: your body, your mind, your talent, your schemes, your will — and even your enemy.

So let me ask you — in your story, are you the turtle, the rabbit, or the one who set the race up and watched them both?`
  }
]

export const StartPage: React.FC<StartPageProps> = ({ onNavigate }) => {
  const [query, setQuery] = useState('')
  const [quoteIndex, setQuoteIndex] = useState(() =>
    Math.floor(Math.random() * PHILOSOPHY_QUOTES.length)
  )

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

  const handleNextQuote = (): void => {
    setQuoteIndex((prev) => (prev + 1) % PHILOSOPHY_QUOTES.length)
  }

  const currentQuote = PHILOSOPHY_QUOTES[quoteIndex] || PHILOSOPHY_QUOTES[0]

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

      {/* Philosophy Quotes Showcase */}
      <div className="cosmic-start-quote-card" data-testid="cosmic-start-quote-card">
        <div className="cosmic-start-quote-header">
          <div className="cosmic-start-quote-badge">
            <span className="cosmic-quote-badge-sparkle">✦</span>
            <span>Perspective</span>
          </div>
          <button
            type="button"
            className="cosmic-start-quote-refresh-btn"
            data-testid="cosmic-quote-refresh-btn"
            onClick={handleNextQuote}
            title="Next perspective (refresh quote)"
            aria-label="Next quote"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Next Quote</span>
          </button>
        </div>

        <blockquote className="cosmic-start-quote-text" data-testid="cosmic-quote-text">
          {currentQuote.title && (
            <div className="cosmic-quote-title" data-testid="cosmic-quote-title">
              {currentQuote.title}
            </div>
          )}
          <span className="cosmic-quote-mark cosmic-quote-mark-open">“</span>
          <span className="cosmic-quote-body">{currentQuote.text}</span>
          <span className="cosmic-quote-mark cosmic-quote-mark-close">”</span>
        </blockquote>
      </div>
    </div>
  )
}
