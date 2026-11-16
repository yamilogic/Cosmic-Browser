// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { embedVisibleForLayout } from '../../src/renderer/src/components/dashboard/embed-layout'

vi.mock('../../src/renderer/src/platforms/components/PlatformControlModal', () => ({
  PlatformControlModal: (p: { onClose: () => void; onSaved: () => void }) => (
    <div>
      <button onClick={p.onClose}>close-modal</button>
      <button onClick={p.onSaved}>save-modal</button>
    </div>
  )
}))
vi.mock('../../src/renderer/src/hooks/useDashboard', () => ({
  useDashboardStore: { getState: () => ({ loadSnapshot: vi.fn() }) }
}))

import { ControlModalHost } from '../../src/renderer/src/layout/ControlModalHost'

/**
 * F13 (blank Slack area): the native embed must be visible exactly when the layout shows it.
 *  - Platform tab (not a social chat): normal = embed only, split = embed + agent, agent = agent only.
 *  - "Chat with socials":              normal = agent only,  split = embed + agent, agent = EMBED ONLY.
 * The old code hid the embed for every splitMode === 'agent', so the Slack view vanished (blank area)
 * in the social embed-only layout.
 */
describe('embedVisibleForLayout', () => {
  it.each([
    [false, 'normal', true],
    [false, 'split', true],
    [false, 'agent', false],
    [true, 'normal', false],
    [true, 'split', true],
    [true, 'agent', true]
  ] as const)('social=%s mode=%s -> visible=%s', (isSocial, mode, visible) => {
    expect(embedVisibleForLayout(isSocial, mode)).toBe(visible)
  })
})

describe('ControlModalHost', () => {
  const setEmbedVisible = vi.fn()
  const project = { id: 'p1', name: 'P' } as never
  const source = { id: 's1', platform: 'slack' } as never

  beforeEach(() => {
    setEmbedVisible.mockClear()
    ;(window as unknown as { api: unknown }).api = { profiles: { setEmbedVisible } }
  })
  afterEach(cleanup)

  it('renders nothing without a project or a source', () => {
    const { container, rerender } = render(<ControlModalHost project={null} source={source} setSource={vi.fn()} setToast={vi.fn()} />)
    expect(container.innerHTML).toBe('')
    rerender(<ControlModalHost project={project} source={null} setSource={vi.fn()} setToast={vi.fn()} />)
    expect(container.innerHTML).toBe('')
  })

  it('on close: clears the source, shows the embed again and asks the embed to re-measure its bounds', () => {
    const setSource = vi.fn()
    const onBounds = vi.fn()
    window.addEventListener('layout-bounds-change', onBounds)
    render(<ControlModalHost project={project} source={source} setSource={setSource} setToast={vi.fn()} />)
    fireEvent.click(screen.getByText('close-modal'))
    window.removeEventListener('layout-bounds-change', onBounds)
    expect(setSource).toHaveBeenCalledWith(null)
    expect(setEmbedVisible).toHaveBeenCalledWith(true)
    expect(onBounds).toHaveBeenCalledTimes(1)
  })

  it('restoreEmbedOnClose=false leaves embed visibility to its owner but still re-measures bounds', () => {
    const onBounds = vi.fn()
    window.addEventListener('layout-bounds-change', onBounds)
    render(<ControlModalHost project={project} source={source} setSource={vi.fn()} setToast={vi.fn()} restoreEmbedOnClose={false} />)
    fireEvent.click(screen.getByText('close-modal'))
    window.removeEventListener('layout-bounds-change', onBounds)
    expect(setEmbedVisible).not.toHaveBeenCalled()
    expect(onBounds).toHaveBeenCalledTimes(1)
  })

  it('on save: shows the toast', () => {
    const setToast = vi.fn()
    render(<ControlModalHost project={project} source={source} setSource={vi.fn()} setToast={setToast} />)
    fireEvent.click(screen.getByText('save-modal'))
    expect(setToast).toHaveBeenCalledWith('Platform settings saved.')
  })
})
