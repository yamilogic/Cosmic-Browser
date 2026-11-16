// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

/**
 * T01 — Sidebar bottom actions (Settings, Observer, Profiles) must sit at the bottom of the
 * sidebar, not directly under the project list with an empty gap below.
 *
 * Root cause (was): the <aside class="sidebar"> had auto height inside a non-flex wrapper, so
 * `margin-top: auto` on the footer had no free space to absorb. jsdom does no layout, so this
 * test checks the layout CONTRACT: the stylesheet rules that make the aside fill its panel and
 * keep the footer pinned, plus the wrapper class used by SidebarContainer.
 */
const SRC = resolve(__dirname, '../../src/renderer/src')
const baseCss = readFileSync(resolve(SRC, 'styles/01-base.css'), 'utf8')
const containerSrc = readFileSync(resolve(SRC, 'layout/SidebarContainer.tsx'), 'utf8')

function mountSidebarSkeleton(): { panel: HTMLElement; aside: HTMLElement; footer: HTMLElement } {
  document.body.innerHTML = `
    <div class="sidebar-panel-body" data-testid="panel">
      <aside class="sidebar" data-testid="aside">
        <ul><li>Test-card01</li></ul>
        <div class="sidebar-bottom-actions-pinned" data-testid="footer">Settings</div>
      </aside>
    </div>`
  return {
    panel: document.querySelector('[data-testid="panel"]') as HTMLElement,
    aside: document.querySelector('[data-testid="aside"]') as HTMLElement,
    footer: document.querySelector('[data-testid="footer"]') as HTMLElement
  }
}

beforeAll(() => {
  const style = document.createElement('style')
  style.textContent = baseCss
  document.head.appendChild(style)
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sidebar pinned footer layout (T01)', () => {
  it('SidebarContainer wraps the project sidebar in the .sidebar-panel-body flex column', () => {
    expect(containerSrc).toContain('sidebar-panel-body')
    // the old wrapper relied on utility classes that do not exist (min-h-0) and was not a flex container
    expect(containerSrc).not.toMatch(/className="flex-1 w-full min-h-0 overflow-hidden"[^>]*>\s*<ProfileSidebar/)
  })

  it('the panel body is a column flex container that can shrink (so the aside can fill it)', () => {
    const { panel } = mountSidebarSkeleton()
    const cs = getComputedStyle(panel)
    expect(cs.display).toBe('flex')
    expect(cs.flexDirection).toBe('column')
    expect(['0', '0px']).toContain(cs.minHeight)
    expect(cs.overflow).toBe('hidden')
  })

  it('the aside fills the panel height instead of being content-height', () => {
    const { aside } = mountSidebarSkeleton()
    const cs = getComputedStyle(aside)
    expect(cs.flexGrow).toBe('1')
    expect(['0', '0px']).toContain(cs.minHeight)
    expect(cs.width).toBe('100%')
    expect(cs.overflowY === 'auto' || cs.overflow === 'auto').toBe(true)
  })

  it('the footer stays visible while the list scrolls and has a divider above it', () => {
    const { footer } = mountSidebarSkeleton()
    const cs = getComputedStyle(footer)
    expect(cs.position).toBe('sticky')
    expect(cs.bottom).toBe('0px')
    expect(cs.borderTopWidth).not.toBe('')
    expect(cs.borderTopStyle).toBe('solid')
  })
})
