// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ComposerAutocompletePopover from '../../src/renderer/src/components/dashboard/ComposerAutocompletePopover'
import type { ProjectSource } from '../../src/shared/dashboard-contract'

describe('ComposerAutocompletePopover UI tests', () => {
  afterEach(cleanup)

  const sampleSources: ProjectSource[] = [
    {
      id: 'src-1',
      kind: 'browser',
      platform: 'slack',
      workspaceId: 'team-1',
      workspaceName: 'AgentWork',
      role: 'client',
      backfillDays: 7,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      enabled: true,
      channels: [
        {
          id: 'C0CF72BSYKT',
          name: 'agentworkprojecttesting',
          isPrivate: true,
          isDm: false,
          enabled: true,
          agentRead: true,
          agentWrite: true
        },
        {
          id: 'D0C7E3FSVNE',
          name: '@Ashutosh',
          isPrivate: false,
          isDm: true,
          enabled: true,
          agentRead: true,
          agentWrite: true
        }
      ]
    },
    {
      id: 'src-2',
      kind: 'browser',
      platform: 'teams',
      workspaceId: 'team-2',
      workspaceName: 'Engineering Teams',
      role: 'client',
      backfillDays: 7,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      enabled: true,
      channels: [
        {
          id: 'T-general',
          name: 'general',
          isPrivate: false,
          isDm: false,
          enabled: true
        }
      ]
    }
  ]

  it('renders account and platform suggestions when trigger is @', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <ComposerAutocompletePopover
        trigger="@"
        query=""
        sources={sampleSources}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    expect(screen.getByRole('listbox')).toBeDefined()
    expect(screen.getByText('@slack')).toBeDefined()
    expect(screen.getByText('@whatsapp')).toBeDefined()
    expect(screen.getByText('@teams')).toBeDefined()
    expect(screen.getByText('@AgentWork')).toBeDefined()
    expect(screen.getByText('@EngineeringTeams')).toBeDefined()

    // Click platform suggestion
    fireEvent.click(screen.getByText('@slack'))
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        insertText: '@slack '
      })
    )
  })

  it('renders channel and contact suggestions when trigger is #', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <ComposerAutocompletePopover
        trigger="#"
        query=""
        sources={sampleSources}
        channels={sampleSources[0].channels}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    expect(screen.getByRole('listbox')).toBeDefined()
    expect(screen.getByText('#agentworkprojecttesting')).toBeDefined()
    expect(screen.getByText('@Ashutosh')).toBeDefined()

    // Click contact suggestion
    fireEvent.click(screen.getByText('@Ashutosh'))
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        insertText: '#Ashutosh '
      })
    )
  })

  it('renders slash commands when trigger is /', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <ComposerAutocompletePopover
        trigger="/"
        query=""
        sources={sampleSources}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    expect(screen.getByRole('listbox')).toBeDefined()
    expect(screen.getByText('/send')).toBeDefined()
    expect(screen.getByText('/ai-ans')).toBeDefined()
    expect(screen.getByText('/help')).toBeDefined()
    expect(screen.getByText('/help-slack')).toBeDefined()
    expect(screen.getByText('/help-whatsapp')).toBeDefined()
    expect(screen.getByText('/help-teams')).toBeDefined()
    expect(screen.getByText('/clear')).toBeDefined()

    // Click /send command
    fireEvent.click(screen.getByText('/send'))
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        insertText: '/send : '
      })
    )
  })

  it('filters items correctly according to query', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <ComposerAutocompletePopover
        trigger="/"
        query="help"
        sources={sampleSources}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    expect(screen.getByText('/help')).toBeDefined()
    expect(screen.getByText('/help-slack')).toBeDefined()
    expect(screen.getByText('/help-whatsapp')).toBeDefined()
    expect(screen.getByText('/help-teams')).toBeDefined()
    expect(screen.queryByText('/send')).toBeNull()
  })

  it('filters platform mentions when typing query after @', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <ComposerAutocompletePopover
        trigger="@"
        query="what"
        sources={sampleSources}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    expect(screen.getByText('@whatsapp')).toBeDefined()
    expect(screen.queryByText('@slack')).toBeNull()
    expect(screen.queryByText('@teams')).toBeNull()
  })

  it('renders multiplatform channels with proper badges when trigger is #', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    const multiPlatformChannels = [
      {
        id: 'c-slack-1',
        name: 'announcements',
        isPrivate: false,
        isDm: false,
        enabled: true,
        agentRead: true,
        agentWrite: true,
        platform: 'slack'
      },
      {
        id: 'c-wa-1',
        name: 'Client VIP Group',
        isPrivate: false,
        isDm: false,
        enabled: true,
        agentRead: true,
        agentWrite: false,
        platform: 'whatsapp'
      },
      {
        id: 'c-teams-1',
        name: '@Product Lead',
        isPrivate: false,
        isDm: true,
        enabled: true,
        agentRead: true,
        agentWrite: true,
        platform: 'teams'
      }
    ]

    render(
      <ComposerAutocompletePopover
        trigger="#"
        query=""
        sources={sampleSources}
        channels={multiPlatformChannels}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    expect(screen.getByText('#announcements')).toBeDefined()
    expect(screen.getByText('SLACK · WRITE')).toBeDefined()

    expect(screen.getByText('#Client VIP Group')).toBeDefined()
    expect(screen.getByText('WHATSAPP · READ')).toBeDefined()

    expect(screen.getByText('@Product Lead')).toBeDefined()
    expect(screen.getByText('TEAMS · WRITE')).toBeDefined()
  })

  it('stops propagation and calls onSelect when Enter is pressed on window', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <ComposerAutocompletePopover
        trigger="@"
        query=""
        sources={sampleSources}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    const stopPropagationSpy = vi.spyOn(event, 'stopPropagation')
    const stopImmediateSpy = vi.spyOn(event, 'stopImmediatePropagation')

    window.dispatchEvent(event)

    expect(stopPropagationSpy).toHaveBeenCalled()
    expect(stopImmediateSpy).toHaveBeenCalled()
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        insertText: '@slack '
      })
    )
  })

  it('stops propagation and calls onClose when Escape is pressed on window', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <ComposerAutocompletePopover
        trigger="@"
        query=""
        sources={sampleSources}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    const stopPropagationSpy = vi.spyOn(event, 'stopPropagation')

    window.dispatchEvent(event)

    expect(stopPropagationSpy).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('suppresses @ platforms and # channels when isScoped is true', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    const { unmount } = render(
      <ComposerAutocompletePopover
        trigger="@"
        query=""
        sources={sampleSources}
        isScoped={true}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    // @ inside scoped channel returns null/no items
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.queryByText('@slack')).toBeNull()
    unmount()

    // # inside scoped channel returns null/no items
    render(
      <ComposerAutocompletePopover
        trigger="#"
        query=""
        sources={sampleSources}
        isScoped={true}
        onSelect={onSelect}
        onClose={onClose}
      />
    )
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.queryByText('#agentworkprojecttesting')).toBeNull()
  })

  it('renders scoped channel slash commands (/send, /ai-ans, /ask, /help) when isScoped is true and trigger is /', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()

    render(
      <ComposerAutocompletePopover
        trigger="/"
        query=""
        sources={sampleSources}
        isScoped={true}
        onSelect={onSelect}
        onClose={onClose}
      />
    )

    expect(screen.getByRole('listbox')).toBeDefined()
    expect(screen.getByText('/send')).toBeDefined()
    expect(screen.getByText('Send exact verbatim text directly to this channel: /send : <message>')).toBeDefined()

    expect(screen.getByText('/ai-ans')).toBeDefined()
    expect(screen.getByText('Generate AI response and send directly to this channel: /ai-ans [professional] : <prompt>')).toBeDefined()

    expect(screen.getByText('/ask')).toBeDefined()
    expect(screen.getByText('/help')).toBeDefined()

    // Clicking /send inserts scoped prefix
    fireEvent.click(screen.getByText('/send'))
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        insertText: '/send : '
      })
    )
  })
})
