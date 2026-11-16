// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  pinnedProjectsFor,
  selectProjectFromNavbar,
  visibleNavbarProjects
} from '../../src/renderer/src/layout/navbar-project'
import {
  useReportTopbarMenuOpen,
  useTopbarMenuStore
} from '../../src/renderer/src/lib/topbar-menu-store'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'

/**
 * F10: the top-bar "Select Card" dropdown listed cards that could not be selected.
 *  1. selecting must reset the active tab + native embed (the pre-8df535b handler did; it regressed)
 *  2. the list must hide completed/removed/hidden cards and other companies' cards (nothing happens
 *     when you pick them: the company filter makes the active card null)
 *  3. while a dropdown is open the native Slack view must be hidden (it paints above DOM menus)
 */
const proj = (id: string, extra: Record<string, unknown> = {}): never =>
  ({ id, name: id, profileId: 'pf1', ...extra }) as never

describe('visibleNavbarProjects', () => {
  const companies = [{ id: 'c1' }, { id: 'c2' }] as never[]

  it('without an active company shows everything that is not completed, removed or hidden', () => {
    const list = visibleNavbarProjects(
      [proj('a'), proj('b', { workflowStatus: 'completed' }), proj('c', { workflowStatus: 'removed' }), proj('d', { hiddenInSidebar: true }), proj('e', { workflowStatus: 'stopped' })],
      null,
      companies
    )
    expect(list.map((p) => p.id)).toEqual(['a', 'e'])
  })

  it('with an active company shows only its cards; cards without a company belong to the FIRST company', () => {
    const projects = [proj('a', { companyId: 'c1' }), proj('b', { companyId: 'c2' }), proj('legacy')]
    expect(visibleNavbarProjects(projects, companies[0], companies).map((p) => p.id)).toEqual(['a', 'legacy'])
    expect(visibleNavbarProjects(projects, companies[1], companies).map((p) => p.id)).toEqual(['b'])
  })
})

describe('selectProjectFromNavbar', () => {
  const setEmbedVisible = vi.fn()
  const clearCardSlackEmbed = vi.fn()
  beforeEach(() => {
    setEmbedVisible.mockClear()
    clearCardSlackEmbed.mockClear()
    ;(window as unknown as { api: unknown }).api = { profiles: { setEmbedVisible, clearCardSlackEmbed } }
    useDashboardStore.setState({ cosmicSelectedCardId: 'old', basicActiveTab: 'slack', dashboardOpen: false })
    useProfileStore.setState({ activeAppId: 'slack' } as never)
  })
  afterEach(cleanup)

  it('selects the card, returns to its dashboard tab, clears the active app and parks the native embed', () => {
    selectProjectFromNavbar('p2', 'pf9')
    const s = useDashboardStore.getState()
    expect(s.cosmicSelectedCardId).toBe('p2')
    expect(s.cosmicLevel1).toBe('pf9')
    expect(s.basicActiveTab).toBe('dashboard') // was left on 'slack' before: picking another card did nothing
    expect(useProfileStore.getState().activeAppId).toBeNull()
    expect(setEmbedVisible).toHaveBeenCalledWith(false)
    expect(clearCardSlackEmbed).toHaveBeenCalled()
  })
})

describe('useReportTopbarMenuOpen', () => {
  afterEach(cleanup)

  it('reports open while a dropdown is open and clears on close and unmount', () => {
    const { rerender, unmount } = renderHook(({ open }) => useReportTopbarMenuOpen(open), { initialProps: { open: false } })
    expect(useTopbarMenuStore.getState().open).toBe(false)
    act(() => rerender({ open: true }))
    expect(useTopbarMenuStore.getState().open).toBe(true)
    act(() => rerender({ open: false }))
    expect(useTopbarMenuStore.getState().open).toBe(false)
    act(() => rerender({ open: true }))
    unmount()
    expect(useTopbarMenuStore.getState().open).toBe(false)
  })
})

/**
 * Pinning a card (sidebar, Basic or Cosmic look) stores the id in snapshot.pinnedOrder. The bookmark
 * bar used to filter on a `p.isPinned` field that does not exist, so a pinned card never appeared
 * there ("Pin project cards from the sidebar to bookmark them here" stayed even after pinning).
 */
describe('pinnedProjectsFor', () => {
  const list = [proj('a'), proj('b'), proj('c')]

  it('returns the pinned cards in pin order (newest pin first, as the sidebar stores it)', () => {
    expect(pinnedProjectsFor(list, ['c', 'a']).map((p) => p.id)).toEqual(['c', 'a'])
  })

  it('ignores ids that are not in the visible list (deleted / hidden / other company)', () => {
    expect(pinnedProjectsFor(list, ['zzz', 'b']).map((p) => p.id)).toEqual(['b'])
  })

  it('nothing pinned (or no snapshot yet) -> empty, so the hint shows', () => {
    expect(pinnedProjectsFor(list, [])).toEqual([])
    expect(pinnedProjectsFor(list, undefined)).toEqual([])
  })
})
