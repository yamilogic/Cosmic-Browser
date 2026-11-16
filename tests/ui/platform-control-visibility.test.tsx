import { describe, expect, it } from 'vitest'
import {
  pickControlProject,
  platformControlFor
} from '../../src/renderer/src/layout/platform-control'

/**
 * F9: the right rail must offer the Slack / Teams / WhatsApp control button whenever a card's
 * platform tab is open. It used to depend on the company-filtered `activeCardProject`, so a card the
 * rail itself was describing (via `resolvedActiveCardProject`) could show no control button and the
 * modal never rendered.
 */
describe('platformControlFor', () => {
  it.each([
    ['slack', 'slack', 'Slack Control'],
    ['teams', 'teams', 'Teams Control'],
    ['c:teams', 'teams', 'Teams Control'],
    ['whatsapp', 'whatsapp', 'WhatsApp Control'],
    ['c:whatsapp', 'whatsapp', 'WhatsApp Control']
  ])('card tab %s -> %s control', (tab, platform, label) => {
    expect(platformControlFor({ topbarMode: 'card', hasProject: true, basicActiveTab: tab })).toEqual({ platform, label })
  })

  it('no control on dashboard, agent, web or link tabs', () => {
    for (const tab of ['dashboard', 'xomni', 'ai', 'settings', 'c:link:abc', 'c:preset:google', null, undefined]) {
      expect(platformControlFor({ topbarMode: 'card', hasProject: true, basicActiveTab: tab })).toBeNull()
    }
  })

  it('no control in browser mode or without a project', () => {
    expect(platformControlFor({ topbarMode: 'browser', hasProject: true, basicActiveTab: 'slack' })).toBeNull()
    expect(platformControlFor({ topbarMode: 'card', hasProject: false, basicActiveTab: 'slack' })).toBeNull()
  })
})

describe('pickControlProject', () => {
  const a = { id: 'a' } as never
  const b = { id: 'b' } as never
  it('prefers the active (company-filtered) card, falls back to the one the rail shows', () => {
    expect(pickControlProject(a, b)).toBe(a)
    expect(pickControlProject(null, b)).toBe(b)
    expect(pickControlProject(null, null)).toBeNull()
  })
})
