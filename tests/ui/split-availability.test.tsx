import { describe, expect, it } from 'vitest'
import { splitAvailableFor } from '../../src/renderer/src/layout/platform-control'

/**
 * F12: the top-bar split button (platform embed + agent chat side by side) was disabled whenever the
 * company-filtered active card was null, even though a card was selected and shown, so clicking it did
 * nothing. In card mode it is available whenever a card is shown; in browser mode it needs a
 * secondary split target.
 */
describe('splitAvailableFor', () => {
  it('card mode: available when a card is shown, regardless of the company filter', () => {
    expect(splitAvailableFor('card', true, false)).toBe(true)
    expect(splitAvailableFor('card', false, true)).toBe(false) // no card -> nothing to split
  })
  it('browser mode: available only with a secondary split target', () => {
    expect(splitAvailableFor('browser', false, true)).toBe(true)
    expect(splitAvailableFor('browser', true, false)).toBe(false)
  })
})
