import type { WebContentsView } from 'electron'
import { describe, expect, it } from 'vitest'
import {
  cardViewKey,
  resolveViewForApp,
  viewKey
} from '../../../src/main/profiles/view-resolver'

/**
 * T02 characterization of resolveViewForApp. Cases marked BUG-I2 pin the cross-card/profile
 * fallback that T38 will remove; that ticket must change those expectations deliberately.
 */
function fakeView(url: string, destroyed = false): WebContentsView {
  return {
    webContents: { isDestroyed: () => destroyed, getURL: () => url }
  } as unknown as WebContentsView
}

const SLACK = 'https://app.slack.com/client/T1'

describe('resolveViewForApp (current behaviour)', () => {
  it('prefers the active card embed when it matches app and project', () => {
    const embed = fakeView(SLACK)
    const profile = fakeView(SLACK)
    const views = new Map([
      [cardViewKey('proj-1', 'slack'), embed],
      [viewKey('prof-1', 'slack'), profile]
    ])
    expect(resolveViewForApp(views, cardViewKey('proj-1', 'slack'), 'slack', 'proj-1', 'prof-1')).toBe(embed)
  })

  it("uses the project's card view before the profile view", () => {
    const card = fakeView(SLACK)
    const profile = fakeView(SLACK)
    const views = new Map([
      [cardViewKey('proj-1', 'slack'), card],
      [viewKey('prof-1', 'slack'), profile]
    ])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBe(card)
  })

  it('uses the profile view when the card has none', () => {
    const profile = fakeView(SLACK)
    const views = new Map([[viewKey('prof-1', 'slack'), profile]])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBe(profile)
  })

  it('skips destroyed views', () => {
    const dead = fakeView(SLACK, true)
    const views = new Map([[cardViewKey('proj-1', 'slack'), dead]])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBeNull()
  })

  it('does not treat a Slack view as a Teams view', () => {
    const views = new Map([[viewKey('prof-1', 'slack'), fakeView(SLACK)]])
    // loaded-check fails for teams, and key matching only accepts ":teams" / "-teams"
    expect(resolveViewForApp(views, null, 'teams', undefined, 'prof-1')).toBeNull()
  })

  it('BUG-I2: returns ANOTHER card\'s loaded view when this card has none (cross-card leak)', () => {
    const foreign = fakeView(SLACK)
    const views = new Map([[cardViewKey('other-card', 'slack'), foreign]])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBe(foreign)
  })

  it('BUG-I2: returns ANOTHER profile\'s view when nothing else matches', () => {
    const foreign = fakeView(SLACK)
    const views = new Map([[viewKey('other-profile', 'slack'), foreign]])
    expect(resolveViewForApp(views, null, 'slack', undefined, 'prof-1')).toBe(foreign)
  })

  it('BUG-I2: card embed key matches by substring, so proj-1 also matches proj-10', () => {
    const wrong = fakeView(SLACK)
    const views = new Map([[cardViewKey('proj-10', 'slack'), wrong]])
    expect(resolveViewForApp(views, cardViewKey('proj-10', 'slack'), 'slack', 'proj-1', 'prof-1')).toBe(wrong)
  })

  it('falls back to a not-yet-loaded card view, then profile view (step 5)', () => {
    const card = fakeView('about:blank')
    const profile = fakeView('about:blank')
    const views = new Map([
      [cardViewKey('proj-1', 'slack'), card],
      [viewKey('prof-1', 'slack'), profile]
    ])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBe(card)
    const onlyProfile = new Map([[viewKey('prof-1', 'slack'), profile]])
    expect(resolveViewForApp(onlyProfile, null, 'slack', 'proj-1', 'prof-1')).toBe(profile)
  })
})
