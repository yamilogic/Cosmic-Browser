import { describe, expect, it } from 'vitest'
import { childDirectSendText } from '../../../src/renderer/src/components/dashboard/chat/chat-helpers'

/**
 * F8: inside a channel-scoped CHILD chat, text without a command is posted to that channel (no
 * `@slack #channel` prefix needed, and `@`/`#` inside the text do not turn it into a command).
 * A command with a header (`@AgentWork #chan /send : x`, `/ai-ans : q`, `/ask : q`) is for the engine.
 */
describe('childDirectSendText', () => {
  it.each([
    ['hiii', 'hiii'],
    ['do your work', 'do your work'],
    ['hi @bob, see #general', 'hi @bob, see #general'], // mentions inside plain text are plain text
    ['/send : hello', 'hello'],
    ['/send hello there', 'hello there']
  ])('posts %j -> %j', (input, expected) => {
    expect(childDirectSendText(input)).toBe(expected)
  })

  it.each([
    '/ask : status?',
    '/ai-ans [friendly] : tell me 3 anime',
    '/help',
    '/status',
    '@AgentWork #agentworkprojecttesting /send : hello world', // header + command: the engine parses it
    '#general /ai-ans : question',
    '/scrape',
    '   '
  ])('leaves %j to the engine (null)', (input) => {
    expect(childDirectSendText(input)).toBeNull()
  })
})
