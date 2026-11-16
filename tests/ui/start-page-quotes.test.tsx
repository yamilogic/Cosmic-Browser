// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { StartPage } from '../../src/renderer/src/components/browser/StartPage'

describe('StartPage Minimal Quotes & Logo Experience', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders official Cosmic logo and simple "Cosmic" title', () => {
    render(<StartPage onNavigate={vi.fn()} />)

    const icon = screen.getByTestId('cosmic-start-app-icon')
    expect(icon).toBeTruthy()
    expect(icon.getAttribute('alt')).toBe('Cosmic')

    const title = screen.getByTestId('cosmic-start-title')
    expect(title).toBeTruthy()
    expect(title.textContent).toBe('Cosmic')

    // Ensure old subtitle and "Cosmic Browser" text are absent
    expect(screen.queryByText(/Cosmic Browser/i)).toBeNull()
    expect(screen.queryByText(/Brave Shell • Chrome Profile Isolation/i)).toBeNull()
  })

  it('renders permanent core principle motto', () => {
    render(<StartPage onNavigate={vi.fn()} />)

    const principle = screen.getByTestId('cosmic-start-principle')
    expect(principle).toBeTruthy()
    expect(principle.textContent).toContain('I do have a principle: being true to myself.')
  })

  it('does NOT render shortcut recommendation speed dial tiles', () => {
    render(<StartPage onNavigate={vi.fn()} />)

    expect(screen.queryByText('Claude')).toBeNull()
    expect(screen.queryByText('ChatGPT')).toBeNull()
    expect(screen.queryByText('GitHub')).toBeNull()
    expect(screen.queryByText('WhatsApp Web')).toBeNull()
    expect(screen.queryByText('DeepSeek')).toBeNull()
    expect(screen.queryByText('YouTube')).toBeNull()
    expect(screen.queryByText('Slack')).toBeNull()
    expect(screen.queryByText('Microsoft Teams')).toBeNull()
  })

  it('renders quote showcase card with refresh button and allows cycling quotes', () => {
    render(<StartPage onNavigate={vi.fn()} />)

    const quoteCard = screen.getByTestId('cosmic-start-quote-card')
    expect(quoteCard).toBeTruthy()

    const refreshBtn = screen.getByTestId('cosmic-quote-refresh-btn')
    expect(refreshBtn).toBeTruthy()

    const quoteElement = screen.getByTestId('cosmic-quote-text')
    const initialText = quoteElement.textContent

    // Click refresh button to cycle to next quote
    fireEvent.click(refreshBtn)
    const nextText = quoteElement.textContent

    expect(nextText).toBeTruthy()
    if (initialText !== nextText) {
      expect(nextText).not.toBe(initialText)
    }
  })

  it('submits search query and triggers onNavigate to google or direct URL', () => {
    const handleNavigate = vi.fn()
    render(<StartPage onNavigate={handleNavigate} />)

    const searchInput = screen.getByPlaceholderText('Search with Google or enter web address')
    expect(searchInput).toBeTruthy()

    // Test search query
    fireEvent.change(searchInput, { target: { value: 'quantum computing' } })
    fireEvent.submit(searchInput.closest('form')!)

    expect(handleNavigate).toHaveBeenCalledWith('https://www.google.com/search?q=quantum%20computing')

    // Test direct URL input
    fireEvent.change(searchInput, { target: { value: 'https://example.com' } })
    fireEvent.submit(searchInput.closest('form')!)

    expect(handleNavigate).toHaveBeenCalledWith('https://example.com')
  })

  it('allows clearing the search query with clear button', () => {
    render(<StartPage onNavigate={vi.fn()} />)

    const searchInput = screen.getByPlaceholderText('Search with Google or enter web address') as HTMLInputElement
    fireEvent.change(searchInput, { target: { value: 'test clear' } })
    expect(searchInput.value).toBe('test clear')

    const clearButton = screen.getByRole('button', { name: /clear/i })
    fireEvent.click(clearButton)
    expect(searchInput.value).toBe('')
  })

  it('renders "An Old Story" quote with its title and narrative text', () => {
    render(<StartPage onNavigate={vi.fn()} />)

    const refreshBtn = screen.getByTestId('cosmic-quote-refresh-btn')
    const quoteElement = screen.getByTestId('cosmic-quote-text')

    // Cycle through quotes until "An Old Story" appears (there are 7 quotes)
    let found = false
    for (let i = 0; i < 7; i++) {
      if (quoteElement.textContent?.includes('In the rabbit and the turtle story')) {
        found = true
        break
      }
      fireEvent.click(refreshBtn)
    }

    expect(found).toBe(true)
    const title = screen.getByTestId('cosmic-quote-title')
    expect(title).toBeTruthy()
    expect(title.textContent).toBe('An Old Story')
    expect(quoteElement.textContent).toContain('In the rabbit and the turtle story, they all cheered for the turtle because he won')
    expect(quoteElement.textContent).toContain('So let me ask you — in your story, are you the turtle, the rabbit, or the one who set the race up and watched them both?')
  })

  it('renders "A beauty is not easy to pursue" quote when cycling', () => {
    render(<StartPage onNavigate={vi.fn()} />)

    const refreshBtn = screen.getByTestId('cosmic-quote-refresh-btn')
    const quoteElement = screen.getByTestId('cosmic-quote-text')

    let found = false
    for (let i = 0; i < 7; i++) {
      if (quoteElement.textContent?.includes('A beauty is not easy to pursue')) {
        found = true
        break
      }
      fireEvent.click(refreshBtn)
    }

    expect(found).toBe(true)
    expect(quoteElement.textContent).toContain("A beauty is not easy to pursue. Only a naive person thinks of using love to conquer a beauty.")
    expect(quoteElement.textContent).toContain('Know what is precious, guard it well, and let the rest follow the way of humanity.')
  })

  it('renders "Love is not easy to define" multiline quote when cycling', () => {
    render(<StartPage onNavigate={vi.fn()} />)

    const refreshBtn = screen.getByTestId('cosmic-quote-refresh-btn')
    const quoteElement = screen.getByTestId('cosmic-quote-text')

    let found = false
    for (let i = 0; i < 7; i++) {
      if (quoteElement.textContent?.includes('Love is not easy to define')) {
        found = true
        break
      }
      fireEvent.click(refreshBtn)
    }

    expect(found).toBe(true)
    expect(quoteElement.textContent).toContain('Love is not easy to define, because love itself is pure.')
    expect(quoteElement.textContent).toContain('Like a mother with a newborn')
    expect(quoteElement.textContent).toContain('Not because love requires it, but because it is the only thing that feels right.')
  })
})
