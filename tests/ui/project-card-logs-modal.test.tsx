/* eslint-disable @typescript-eslint/no-explicit-any */
// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProjectCardLogsModal } from '../../src/renderer/src/components/dashboard/ProjectCardLogsModal'
import type { LogEntry } from '../../src/shared/ipc-contract'

describe('ProjectCardLogsModal UI', () => {
  let logListener: ((entry: LogEntry) => void) | null = null
  let mockProjectLogs: LogEntry[] = []
  const testProjectId = 'project-alpha-123'
  const testProjectName = 'Alpha Workspace'

  beforeEach(() => {
    logListener = null
    mockProjectLogs = [
      {
        id: 'proj-log-1',
        level: 'info',
        category: 'schedule',
        message: 'Sync poller schedule fired every 5m',
        projectId: testProjectId,
        meta: { intervalSeconds: 300 },
        ts: new Date().toISOString()
      },
      {
        id: 'proj-log-2',
        level: 'warn',
        category: 'throttle',
        message: 'Slack API rate threshold reached, backing off 2500ms',
        projectId: testProjectId,
        meta: { delayMs: 2500 },
        ts: new Date().toISOString()
      },
      {
        id: 'proj-log-3',
        level: 'error',
        category: 'ai',
        message: 'Copilot query failed: context quota exceeded',
        projectId: testProjectId,
        ts: new Date().toISOString()
      }
    ]

    const off = (): void => undefined
    ;(window as any).api = {
      logs: {
        getRecent: vi.fn(async () => []),
        getProjectLogs: vi.fn(async (pid: string) =>
          pid === testProjectId ? [...mockProjectLogs] : []
        ),
        clearProjectLogs: vi.fn(async () => {
          mockProjectLogs = []
        }),
        onLogEntry: vi.fn((cb: (entry: LogEntry) => void) => {
          logListener = cb
          return off
        })
      }
    }

    Element.prototype.scrollIntoView = vi.fn()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders nothing when open is false', () => {
    const { container } = render(
      <ProjectCardLogsModal
        open={false}
        onClose={vi.fn()}
        projectId={testProjectId}
        projectName={testProjectName}
      />
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders modal with project name and loaded logs when open', async () => {
    render(
      <ProjectCardLogsModal
        open={true}
        onClose={vi.fn()}
        projectId={testProjectId}
        projectName={testProjectName}
      />
    )

    await act(async () => {
      await Promise.resolve()
    })

    expect(screen.getByText('Project Card Logs')).toBeTruthy()
    expect(screen.getByText('Alpha Workspace')).toBeTruthy()
    expect(screen.getByText('Sync poller schedule fired every 5m')).toBeTruthy()
    expect(screen.getByText('Slack API rate threshold reached, backing off 2500ms')).toBeTruthy()
    expect(screen.getByText('Copilot query failed: context quota exceeded')).toBeTruthy()
    expect(
      screen.getByText((_content, element) => element?.textContent === 'Showing 3 of 3 entries')
    ).toBeTruthy()
  })

  it('filters logs by category chip', async () => {
    render(
      <ProjectCardLogsModal
        open={true}
        onClose={vi.fn()}
        projectId={testProjectId}
        projectName={testProjectName}
      />
    )

    await act(async () => {
      await Promise.resolve()
    })

    const throttleChip = screen.getByRole('button', { name: /Throttling/i })
    act(() => {
      fireEvent.click(throttleChip)
    })

    expect(screen.getByText('Slack API rate threshold reached, backing off 2500ms')).toBeTruthy()
    expect(screen.queryByText('Sync poller schedule fired every 5m')).toBeNull()
  })

  it('filters logs by level selector', async () => {
    render(
      <ProjectCardLogsModal
        open={true}
        onClose={vi.fn()}
        projectId={testProjectId}
        projectName={testProjectName}
      />
    )

    await act(async () => {
      await Promise.resolve()
    })

    const levelSelect = screen.getByRole('combobox')
    act(() => {
      fireEvent.change(levelSelect, { target: { value: 'error' } })
    })

    expect(screen.getByText('Copilot query failed: context quota exceeded')).toBeTruthy()
    expect(screen.queryByText('Sync poller schedule fired every 5m')).toBeNull()
  })

  it('filters logs by search query input', async () => {
    render(
      <ProjectCardLogsModal
        open={true}
        onClose={vi.fn()}
        projectId={testProjectId}
        projectName={testProjectName}
      />
    )

    await act(async () => {
      await Promise.resolve()
    })

    const searchInput = screen.getByPlaceholderText(/Search logs.../i)
    act(() => {
      fireEvent.change(searchInput, { target: { value: 'rate threshold' } })
    })

    expect(screen.getByText('Slack API rate threshold reached, backing off 2500ms')).toBeTruthy()
    expect(screen.queryByText('Copilot query failed: context quota exceeded')).toBeNull()
  })

  it('receives live log entry for active project and ignores other projects', async () => {
    render(
      <ProjectCardLogsModal
        open={true}
        onClose={vi.fn()}
        projectId={testProjectId}
        projectName={testProjectName}
      />
    )

    await act(async () => {
      await Promise.resolve()
    })

    expect(logListener).not.toBeNull()

    // Dispatch log for other project -> should be ignored
    act(() => {
      logListener?.({
        id: 'foreign-log',
        level: 'info',
        category: 'sync',
        message: 'Foreign project scrape completed',
        projectId: 'project-other-456',
        ts: new Date().toISOString()
      })
    })

    expect(screen.queryByText('Foreign project scrape completed')).toBeNull()

    // Dispatch log for this project -> should appear
    act(() => {
      logListener?.({
        id: 'live-proj-log',
        level: 'info',
        category: 'dispatch',
        message: 'Direct API message posted to channel #general',
        projectId: testProjectId,
        ts: new Date().toISOString()
      })
    })

    expect(screen.getByText('Direct API message posted to channel #general')).toBeTruthy()
  })

  it('clears project logs when clear button is clicked', async () => {
    render(
      <ProjectCardLogsModal
        open={true}
        onClose={vi.fn()}
        projectId={testProjectId}
        projectName={testProjectName}
      />
    )

    await act(async () => {
      await Promise.resolve()
    })

    const clearBtn = screen.getByRole('button', { name: /Clear Logs/i })
    await act(async () => {
      fireEvent.click(clearBtn)
    })

    expect((window as any).api.logs.clearProjectLogs).toHaveBeenCalledWith(testProjectId)
    expect(
      screen.getByText(/No logs found for this project card in the last 15 minutes/i)
    ).toBeTruthy()
  })

  it('calls onClose when close button is clicked', async () => {
    const handleClose = vi.fn()
    render(
      <ProjectCardLogsModal
        open={true}
        onClose={handleClose}
        projectId={testProjectId}
        projectName={testProjectName}
      />
    )

    const closeBtn = screen.getByRole('button', { name: '×' })
    act(() => {
      fireEvent.click(closeBtn)
    })

    expect(handleClose).toHaveBeenCalled()
  })
})
