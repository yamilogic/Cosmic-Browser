import { describe, expect, it } from 'vitest'
import {
  GLOBAL_PROFILE_ID,
  isGlobalAccountProfile,
  isIndividualProfile,
  type Profile
} from '../../../src/shared/types'

/**
 * T02 characterization: today's Global / Individual / Observer visibility rules.
 * These pin CURRENT behaviour (including known bugs BUG-S1 / BUG-O1, see
 * .scratch/refactor-plan/05-bug-log.md). When a Stage B ticket changes a rule, the matching
 * case here must be updated in that ticket's commit.
 */
function profile(over: Partial<Profile>): Profile {
  return {
    id: 'p1',
    displayName: 'a@example.com',
    createdAt: '2026-01-01T00:00:00Z',
    avatarColor: '#fff',
    googleAuthStatus: 'signed-in',
    apps: {} as Profile['apps'],
    ...over
  }
}

describe('isGlobalAccountProfile / isIndividualProfile (current truth table)', () => {
  const cases: Array<{
    name: string
    p: Partial<Profile>
    global: boolean
    individual: boolean
  }> = [
    { name: 'the global profile id', p: { id: GLOBAL_PROFILE_ID }, global: true, individual: false },
    { name: 'isGlobalProfile flag', p: { isGlobalProfile: true, hiddenInSidebar: true }, global: true, individual: true },
    { name: 'scope=global', p: { accountScope: 'global' }, global: true, individual: false },
    { name: 'scope=both', p: { accountScope: 'both' }, global: true, individual: true },
    { name: 'scope=individual (visible)', p: { accountScope: 'individual' }, global: false, individual: true },
    { name: 'no scope, hidden in sidebar', p: { hiddenInSidebar: true }, global: false, individual: true },
    // BUG-S1: a visible profile with no scope counts as GLOBAL
    { name: 'no scope, visible (BUG-S1: defaults to global)', p: {}, global: true, individual: false },
    // BUG-O1: observer profiles with a visible sidebar row behave as GLOBAL
    { name: 'scope=observer, visible (BUG-O1: treated as global)', p: { accountScope: 'observer' }, global: true, individual: false },
    { name: 'scope=observer, hidden', p: { accountScope: 'observer', hiddenInSidebar: true }, global: false, individual: false }
  ]

  for (const c of cases) {
    it(`${c.name}: global=${c.global}, individual=${c.individual}`, () => {
      const p = profile(c.p)
      expect(isGlobalAccountProfile(p)).toBe(c.global)
      expect(isIndividualProfile(p)).toBe(c.individual)
    })
  }
})
