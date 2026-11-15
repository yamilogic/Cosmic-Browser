// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { ProjectSettingsHubModal } from '../../src/renderer/src/components/hubs/ProjectSettingsHubModal'
import { TabSecurityRadarSection } from '../../src/renderer/src/components/hubs/tab-observability/TabSecurityRadarSection'
import { TabApisSection } from '../../src/renderer/src/components/hubs/tab-observability/TabApisSection'
import { TabStorageSection } from '../../src/renderer/src/components/hubs/tab-observability/TabStorageSection'
import { RightTabActionSidebar } from '../../src/renderer/src/platforms/components/RightTabActionSidebar'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

describe('Project Settings Hub & Per-Project Telemetry Isolation Suite', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  const mockProject: DashboardProject = {
    id: 'card-ashutosh-02',
    name: 'ashutosh-test-02',
    clientName: 'Ashutosh Client',
    workflowStatus: 'active',
    profileId: 'profile-ashutosh',
    teamId: 'T12345',
    appId: 'slack',
    tokenSource: 'oauth',
    monitors: [],
    cardType: 'freelance',
    createdAt: new Date().toISOString(),
    sources: [
      {
        id: 'src-1',
        kind: 'token',
        workspaceId: 'ws-1',
        workspaceName: 'Ashutosh Workspace',
        platform: 'slack',
        profileId: 'profile-ashutosh',
        engineMode: 'direct_api',
        scheduleEnabled: true,
        scheduleIntervalMinutes: 0.5,
        status: 'connected',
        role: 'client',
        enabled: true,
        backfillDays: 7,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        channels: [
          { id: 'C100', name: 'general', enabled: true, agentWrite: false, autoReply: false },
          { id: 'C200', name: 'alerts', enabled: true, agentWrite: true, autoReply: true }
        ]
      }
    ],
    dashboardRules: {
      platforms: { slack: 'on' },
      hideFromDashboard: false
    }
  }

  beforeEach(() => {
    useDashboardStore.setState({
      snapshot: {
        projects: [{ project: mockProject } as any],
        manualTokens: [],
        syncIntervalSeconds: 30
      }
    })

    // Mock window.api.network
    ;(window as any).api = {
      network: {
        getRequests: vi.fn().mockResolvedValue([]),
        getTokens: vi.fn().mockResolvedValue(null),
        getCookies: vi.fn().mockResolvedValue([]),
        executeRequest: vi.fn().mockResolvedValue({ ok: true, statusCode: 200, bodyPreview: '{}' }),
        clear: vi.fn().mockResolvedValue(undefined)
      }
    }
  })

  describe('ProjectSettingsHubModal Component', () => {
    it('renders project metadata, client, and workflow status badge correctly', () => {
      render(
        <ProjectSettingsHubModal
          open={true}
          project={mockProject}
          onClose={vi.fn()}
        />
      )

      expect(screen.getByTestId('project-settings-hub-modal')).toBeTruthy()
      expect(screen.getByText('ashutosh-test-02')).toBeTruthy()
      expect(screen.getByText('Ashutosh Client')).toBeTruthy()
      expect(screen.getByText('card-ashutosh-02')).toBeTruthy()
      expect(screen.getByTestId('workflow-status-toggle')).toBeTruthy()
      expect(screen.getByTestId('workflow-status-toggle').textContent).toContain('Card Active')
    })

    it('toggles workflow status between Card Active and Card Stopped', () => {
      render(
        <ProjectSettingsHubModal
          open={true}
          project={mockProject}
          onClose={vi.fn()}
        />
      )

      const toggle = screen.getByTestId('workflow-status-toggle')
      expect(toggle.textContent).toContain('Card Active')
      fireEvent.click(toggle)
      expect(toggle.textContent).toContain('Card Stopped')
      fireEvent.click(toggle)
      expect(toggle.textContent).toContain('Card Active')
    })

    it('allows changing schedule interval to 20s, 30s, 1m, and 5m', () => {
      render(
        <ProjectSettingsHubModal
          open={true}
          project={mockProject}
          onClose={vi.fn()}
        />
      )

      const btn20s = screen.getByTestId('schedule-interval-20s')
      const btn30s = screen.getByTestId('schedule-interval-30s')
      const btn1m = screen.getByTestId('schedule-interval-1m')
      const btn5m = screen.getByTestId('schedule-interval-5m')

      expect(btn20s).toBeTruthy()
      expect(btn30s).toBeTruthy()
      expect(btn1m).toBeTruthy()
      expect(btn5m).toBeTruthy()

      // Click 20s
      fireEvent.click(btn20s)
      expect(screen.getByTestId('active-interval-badge').textContent).toContain('20s')

      // Click 5m
      fireEvent.click(btn5m)
      expect(screen.getByTestId('active-interval-badge').textContent).toContain('5m')
    })

    it('allows toggling engine mode between Direct API and Browser DOM runner', () => {
      render(
        <ProjectSettingsHubModal
          open={true}
          project={mockProject}
          onClose={vi.fn()}
        />
      )

      const browserEngineBtn = screen.getByTestId('engine-mode-browser')
      const directEngineBtn = screen.getByTestId('engine-mode-direct_api')

      expect(browserEngineBtn).toBeTruthy()
      expect(directEngineBtn).toBeTruthy()

      fireEvent.click(browserEngineBtn)
      fireEvent.click(directEngineBtn)
    })

    it('allows navigating to Channels tab and displays monitored channels and DM toggle', () => {
      render(
        <ProjectSettingsHubModal
          open={true}
          project={mockProject}
          onClose={vi.fn()}
        />
      )

      fireEvent.click(screen.getByTestId('project-settings-tab-channels'))

      expect(screen.getByText('general')).toBeTruthy()
      expect(screen.getByText('alerts')).toBeTruthy()
      expect(screen.getAllByText('Read Monitored').length).toBeGreaterThan(0)
      expect(screen.getAllByText('Write Enabled').length).toBeGreaterThan(0)
    })

    it('allows navigating to Rules tab and toggles card visibility and opens dashboard edit', () => {
      const onOpenRules = vi.fn()
      render(
        <ProjectSettingsHubModal
          open={true}
          project={mockProject}
          onClose={vi.fn()}
          onOpenDashboardRules={onOpenRules}
        />
      )

      fireEvent.click(screen.getByTestId('project-settings-tab-rules'))

      const toggleHideBtn = screen.getByTestId('toggle-hide-dashboard-btn')
      expect(toggleHideBtn.textContent).toContain('Card Visible')
      fireEvent.click(toggleHideBtn)
      expect(toggleHideBtn.textContent).toContain('Card Hidden')

      // Open Dashboard Edit button
      const openRulesBtn = screen.getByText(/Open Dashboard Edit/i)
      expect(openRulesBtn).toBeTruthy()
      fireEvent.click(openRulesBtn)
      expect(onOpenRules).toHaveBeenCalledTimes(1)
    })

    it('saves updated settings to useDashboardStore and invokes onSaved and onClose', async () => {
      const onClose = vi.fn()
      const onSaved = vi.fn()
      const upsertSpy = vi.spyOn(useDashboardStore.getState(), 'upsertProject').mockResolvedValue(undefined as any)

      render(
        <ProjectSettingsHubModal
          open={true}
          project={mockProject}
          onClose={onClose}
          onSaved={onSaved}
        />
      )

      // Change schedule interval to 1m
      fireEvent.click(screen.getByTestId('schedule-interval-1m'))

      // Click Save Changes
      const saveBtn = screen.getByTestId('save-project-settings-btn')
      fireEvent.click(saveBtn)

      await waitFor(() => {
        expect(upsertSpy).toHaveBeenCalled()
      })

      const savedArg = upsertSpy.mock.calls[0][0] as any
      expect(savedArg.id).toBe('card-ashutosh-02')
      expect(savedArg.sources[0].scheduleIntervalMinutes).toBe(1)
      expect(onSaved).toHaveBeenCalledTimes(1)
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('supports multiplatform projects and allows configuring intervals per platform (Slack vs WhatsApp)', async () => {
      const multiSourceProject: DashboardProject = {
        ...mockProject,
        sources: [
          {
            ...mockProject.sources![0],
            platform: 'slack',
            scheduleIntervalMinutes: 0.5
          },
          {
            ...mockProject.sources![0],
            id: 'src-wa',
            platform: 'whatsapp',
            scheduleIntervalMinutes: 5
          }
        ]
      }

      const upsertSpy = vi.spyOn(useDashboardStore.getState(), 'upsertProject').mockResolvedValue(undefined as any)

      render(
        <ProjectSettingsHubModal
          open={true}
          project={multiSourceProject}
          activePlatform="whatsapp"
          onClose={vi.fn()}
        />
      )

      // Active interval for WhatsApp should initially be 5m
      expect(screen.getByTestId('active-interval-badge').textContent).toContain('5m')

      // Switch to Slack tab in modal
      const slackPlatBtn = screen.getByTestId('project-settings-platform-slack')
      expect(slackPlatBtn).toBeTruthy()
      fireEvent.click(slackPlatBtn)

      // Active interval for Slack should be 30s
      expect(screen.getByTestId('active-interval-badge').textContent).toContain('30s')

      // Change Slack interval to 20s and save
      fireEvent.click(screen.getByTestId('schedule-interval-20s'))
      fireEvent.click(screen.getByTestId('save-project-settings-btn'))

      await waitFor(() => {
        expect(upsertSpy).toHaveBeenCalled()
      })

      const saved = upsertSpy.mock.calls[0][0] as any
      const slackSource = saved.sources.find((s: any) => s.platform === 'slack')
      const waSource = saved.sources.find((s: any) => s.platform === 'whatsapp')
      expect(slackSource.scheduleIntervalMinutes).toBe(0.333)
      expect(waSource.scheduleIntervalMinutes).toBe(5)
    })
  })

  describe('Telemetry Isolation & Complete Mock Elimination', () => {
    it('displays authentic 0s and Disconnected / Awaiting Login badge when no calls exist', async () => {
      ;(window as any).api.network.getRequests = vi.fn().mockResolvedValue([])

      render(
        <TabSecurityRadarSection
          platform="teams"
          tabTitle="Unauthenticated Teams Tab"
          partitionKey="persist:card-ashutosh-test-02-teams"
          connectionStatus="Disconnected / Awaiting Login"
          scheduleIntervalMinutes={0.5}
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('metric-total-calls').textContent).toBe('0')
      })

      // Verify authentic 0s on all metrics
      expect(screen.getByTestId('metric-total-calls').textContent).toBe('0')
      expect(screen.getByTestId('metric-polling-calls').textContent).toBe('0')
      expect(screen.getByTestId('metric-agent-writes').textContent).toBe('0')
      expect(screen.getByTestId('metric-user-reads').textContent).toBe('0')

      // Verify connection status badge
      const badge = screen.getByTestId('radar-risk-level-badge')
      expect(badge.textContent).toContain('Disconnected / Awaiting Login')

      // Verify empty endpoints state
      expect(screen.getByTestId('endpoint-frequencies-empty')).toBeTruthy()
      expect(screen.getByTestId('endpoint-frequencies-empty').textContent).toContain(
        'No network traffic intercepted yet for this partition'
      )
    })

    it('computes authentic metrics strictly from intercepted calls without mock fallbacks', async () => {
      ;(window as any).api.network.getRequests = vi.fn().mockResolvedValue([
        {
          id: 'call-1',
          partitionKey: 'persist:card-ashutosh-test-02-slack',
          method: 'GET',
          url: 'https://slack.com/api/client.counts',
          pathname: '/api/client.counts',
          statusCode: 200,
          timestamp: Date.now() - 30000,
          isPolling: true,
          pollIntervalSeconds: 30
        },
        {
          id: 'call-2',
          partitionKey: 'persist:card-ashutosh-test-02-slack',
          method: 'POST',
          url: 'https://slack.com/api/chat.postMessage',
          pathname: '/api/chat.postMessage',
          statusCode: 200,
          timestamp: Date.now(),
          isPolling: false
        }
      ])

      render(
        <TabSecurityRadarSection
          platform="slack"
          tabTitle="Live Slack Card"
          partitionKey="persist:card-ashutosh-test-02-slack"
          connectionStatus="Connected"
          scheduleIntervalMinutes={0.5}
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('metric-total-calls').textContent).toBe('2')
      })

      expect(screen.getByTestId('metric-polling-calls').textContent).toBe('1')
      expect(screen.getByTestId('metric-agent-writes').textContent).toBe('1')
      expect(screen.getByTestId('metric-user-reads').textContent).toBe('0')
    })

    it('TabApisSection shows 0 calls on all endpoints when no calls have been intercepted', async () => {
      ;(window as any).api.network.getRequests = vi.fn().mockResolvedValue([])

      render(
        <TabApisSection
          platform="whatsapp"
          currentUrl="https://web.whatsapp.com"
          partitionKey="persist:card-ashutosh-test-02-whatsapp"
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('tab-apis-section')).toBeTruthy()
      })

      // Check that callCount is 0 calls (not 142 or 412 or 618)
      const countBadges = screen.getAllByText('0 calls')
      expect(countBadges.length).toBeGreaterThan(0)
    })

    it('TabStorageSection shows authentic empty state when unauthenticated', async () => {
      ;(window as any).api.network.getCookies = vi.fn().mockResolvedValue([])
      ;(window as any).api.network.getTokens = vi.fn().mockResolvedValue(null)

      render(
        <TabStorageSection
          platform="teams"
          currentUrl="https://teams.microsoft.com"
          partitionKey="persist:card-ashutosh-test-02-teams"
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('tab-storage-section')).toBeTruthy()
      })

      expect(screen.getByText(/No storage keys or cookies stored for teams in this partition/i)).toBeTruthy()
    })

    it('clears state on partitionKey transition and does not leak traffic between project cards', async () => {
      const getRequestsMock = vi.fn().mockImplementation((key: string) => {
        if (key === 'persist:card-proj-1-slack') {
          return Promise.resolve([
            {
              id: 'call-1',
              partitionKey: 'persist:card-proj-1-slack',
              method: 'GET',
              url: 'https://slack.com/api/conversations.history',
              pathname: '/api/conversations.history',
              statusCode: 200,
              timestamp: Date.now(),
              isPolling: false
            }
          ])
        }
        return Promise.resolve([])
      })
      ;(window as any).api.network.getRequests = getRequestsMock

      const { rerender } = render(
        <TabSecurityRadarSection
          platform="slack"
          tabTitle="Active Project 1"
          partitionKey="persist:card-proj-1-slack"
          connectionStatus="Connected"
          scheduleIntervalMinutes={0.5}
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('metric-total-calls').textContent).toBe('1')
      })

      // Switch to project card 2 (which has 0 calls and is disconnected)
      rerender(
        <TabSecurityRadarSection
          platform="teams"
          tabTitle="Idle Project 2"
          partitionKey="persist:card-proj-2-teams"
          connectionStatus="Disconnected / Awaiting Login"
          scheduleIntervalMinutes={0.5}
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('metric-total-calls').textContent).toBe('0')
      })
      expect(screen.getByTestId('endpoint-frequencies-empty')).toBeTruthy()
    })

    it('clears cookies on partitionKey transition and does not leak session cookies between cards', async () => {
      const getCookiesMock = vi.fn().mockImplementation((key: string) => {
        if (key === 'persist:card-proj-1-slack') {
          return Promise.resolve([
            { name: 'd', value: 'xoxd-secret', domain: '.slack.com', path: '/', secure: true, httpOnly: true }
          ])
        }
        return Promise.resolve([])
      })
      ;(window as any).api.network.getCookies = getCookiesMock

      const { rerender } = render(
        <TabStorageSection
          platform="slack"
          currentUrl="https://app.slack.com"
          partitionKey="persist:card-proj-1-slack"
        />
      )

      await waitFor(() => {
        expect(screen.getByText('d')).toBeTruthy()
      })

      // Switch to card 2 (unauthenticated teams)
      rerender(
        <TabStorageSection
          platform="teams"
          currentUrl="https://teams.microsoft.com"
          partitionKey="persist:card-proj-2-teams"
        />
      )

      await waitFor(() => {
        expect(screen.queryByText('d')).toBeNull()
        expect(screen.getByText(/No storage keys or cookies stored for teams in this partition/i)).toBeTruthy()
      })
    })
  })

  describe('Right Rail Symmetrical Actions on Dashboard & Platform Tabs', () => {
    it('on Dashboard: expanded mode displays Dashboard Edit, Observability, and Project Settings', () => {
      const onOpenDashboardEdit = vi.fn()
      const onOpenTabObservability = vi.fn()
      const onOpenProjectSettings = vi.fn()

      render(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          isDashboard={true}
          platform="dashboard"
          onOpenDashboardEdit={onOpenDashboardEdit}
          onOpenTabObservability={onOpenTabObservability}
          onOpenProjectSettings={onOpenProjectSettings}
        />
      )

      const editActionBtn = screen.getByTestId('right-sidebar-dashboard-edit-btn')
      const obsActionBtn = screen.getByTestId('right-sidebar-project-observability-btn')
      const settingsActionBtn = screen.getByTestId('right-sidebar-project-settings-action-btn')

      expect(editActionBtn).toBeTruthy()
      expect(obsActionBtn).toBeTruthy()
      expect(settingsActionBtn).toBeTruthy()

      fireEvent.click(editActionBtn)
      expect(onOpenDashboardEdit).toHaveBeenCalledTimes(1)

      fireEvent.click(obsActionBtn)
      expect(onOpenTabObservability).toHaveBeenCalledWith('security')

      fireEvent.click(settingsActionBtn)
      expect(onOpenProjectSettings).toHaveBeenCalledTimes(1)

      // Confirm sticky footer button is NOT rendered on Dashboard (avoids duplicate buttons)
      expect(screen.queryByTestId('right-sidebar-sticky-project-settings-btn')).toBeNull()
    })

    it('on Platform Tab: sticky footer contains Project Card Settings and Workspace Re-auth', () => {
      const onOpenProjectSettings = vi.fn()
      const onReauth = vi.fn()

      render(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          isDashboard={false}
          platform="slack"
          onOpenProjectSettings={onOpenProjectSettings}
          onReauthenticate={onReauth}
        />
      )

      const stickySettingsBtn = screen.getByTestId('right-sidebar-sticky-project-settings-btn')
      const stickyReauthBtn = screen.getByTestId('right-sidebar-reauth-btn')

      expect(stickySettingsBtn).toBeTruthy()
      expect(stickyReauthBtn).toBeTruthy()

      fireEvent.click(stickySettingsBtn)
      expect(onOpenProjectSettings).toHaveBeenCalledTimes(1)

      fireEvent.click(stickyReauthBtn)
      expect(onReauth).toHaveBeenCalledTimes(1)
    })
  })
})
