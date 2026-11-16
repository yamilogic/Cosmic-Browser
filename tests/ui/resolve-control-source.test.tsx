import { describe, expect, it } from 'vitest'
import { resolveControlSource } from '../../src/renderer/src/layout/platform-control'

/**
 * F3 leftover: the Control button / permission chip must open the EXACT source it was clicked for.
 * Before, several call sites ignored the source id and opened the first source of the platform, so a
 * user could grant agent write on source A while sends were checked against source B.
 */
const src = (id: string, platform: string, enabled = true): never => ({ id, platform, enabled }) as never

describe('resolveControlSource', () => {
  const sources = [src('s1', 'slack'), src('s2', 'slack'), src('t1', 'teams'), src('w1', 'whatsapp')]

  it('opens the exact source by id, even when an earlier source of the same platform exists', () => {
    expect(resolveControlSource(sources, 's2', 'slack')?.id).toBe('s2')
    expect(resolveControlSource(sources, 'w1', 'slack')?.id).toBe('w1') // id wins over the platform hint
  })

  it('without an id (or an unknown id) falls back to the first enabled source of the platform', () => {
    expect(resolveControlSource(sources, undefined, 'teams')?.id).toBe('t1')
    expect(resolveControlSource(sources, 'nope', 'slack')?.id).toBe('s1')
    expect(resolveControlSource([src('s0', 'slack', false), src('s1', 'slack')], undefined, 'slack')?.id).toBe('s1')
  })

  it('returns null when nothing matches (the caller decides the fallback)', () => {
    expect(resolveControlSource(sources, undefined, 'discord')).toBeNull()
    expect(resolveControlSource(undefined, 's1', 'slack')).toBeNull()
  })
})
