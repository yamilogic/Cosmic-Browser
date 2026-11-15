// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { RightTabActionSidebar } from '../../src/renderer/src/platforms/components/RightTabActionSidebar'
import { TabObservabilityHubModal } from '../../src/renderer/src/components/hubs/TabObservabilityHubModal'
import { TabApisSection } from '../../src/renderer/src/components/hubs/tab-observability/TabApisSection'
import { TabStorageSection } from '../../src/renderer/src/components/hubs/tab-observability/TabStorageSection'
import { TabSecurityRadarSection } from '../../src/renderer/src/components/hubs/tab-observability/TabSecurityRadarSection'

describe('Tab Observability, APIs & Security Hub Suite', () => {
  afterEach(cleanup)

  beforeEach(() => {
    // Mock navigator.clipboard
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined)
      }
    })

    // Mock window.api.network
    ;(window as any).api = {
      network: {
        getRequests: vi.fn().mockResolvedValue([
          {
            id: 'req-1',
            partitionKey: 'persist:slack-test',
            method: 'GET',
            url: 'https://slack.com/api/client.counts',
            hostname: 'slack.com',
            pathname: '/api/client.counts',
            statusCode: 200,
            requestHeaders: {},
            durationMs: 110,
            timestamp: Date.now() - 30000,
            isPolling: true,
            pollIntervalSeconds: 30
          },
          {
            id: 'req-2',
            partitionKey: 'persist:slack-test',
            method: 'POST',
            url: 'https://slack.com/api/chat.postMessage',
            hostname: 'slack.com',
            pathname: '/api/chat.postMessage',
            statusCode: 200,
            requestHeaders: {},
            durationMs: 145,
            timestamp: Date.now(),
            isPolling: false
          }
        ]),
        getTokens: vi.fn().mockResolvedValue({
          partitionKey: 'persist:slack-test',
          bearerToken: 'xoxc-mock-token-12345',
          slackClientToken: 'xoxc-client-67890',
          slackCookie: 'xoxd-cookie-abcde',
          detectedAt: Date.now()
        }),
        getCookies: vi.fn().mockResolvedValue([
          {
            name: 'd',
            value: 'xoxd-cookie-abcde',
            domain: '.slack.com',
            path: '/',
            secure: true,
            httpOnly: true,
            session: true,
            accessCount: 88,
            lastAccessed: Date.now()
          },
          {
            name: 'bcookie',
            value: 'v=2&123456789',
            domain: '.slack.com',
            path: '/',
            secure: true,
            httpOnly: false,
            accessCount: 24,
            lastAccessed: Date.now()
          }
        ]),
        executeRequest: vi.fn().mockResolvedValue({
          ok: true,
          statusCode: 200,
          durationMs: 125,
          responseHeaders: { 'content-type': 'application/json' },
          bodyPreview: JSON.stringify({ ok: true, channel: 'C0123456789' }, null, 2)
        }),
        clear: vi.fn().mockResolvedValue(undefined),
        onOpenDrawer: vi.fn().mockReturnValue(() => {})
      }
    }
  })

  describe('Collapsed Right Rail Symmetrical Layout', () => {
    it('on Dashboard (isDashboard=true), shows Tab, Agent, Dashboard Edit at top and Observability + Project Settings at bottom', () => {
      const onOpenDashboardEdit = vi.fn()
      const onOpenTabObservability = vi.fn()
      const onOpenProjectSettings = vi.fn()
      render(
        <RightTabActionSidebar
          open={false}
          onClose={vi.fn()}
          isDashboard={true}
          onOpenDashboardEdit={onOpenDashboardEdit}
          onOpenTabObservability={onOpenTabObservability}
          onOpenProjectSettings={onOpenProjectSettings}
          platform="dashboard"
        />
      )

      expect(screen.getByTestId('right-rail-tab-btn')).toBeTruthy()
      expect(screen.getByTestId('right-rail-tab-btn').textContent).toContain('📊')
      expect(screen.getByTestId('right-rail-agent-btn')).toBeTruthy()
      const editBtn = screen.getByTestId('right-rail-dashboard-edit-btn')
      expect(editBtn).toBeTruthy()
      fireEvent.click(editBtn)
      expect(onOpenDashboardEdit).toHaveBeenCalledTimes(1)

      expect(screen.getByTestId('right-rail-observability-btn')).toBeTruthy()
      expect(screen.getByTestId('right-rail-project-settings-btn')).toBeTruthy()
    })

    it('on Slack tab (isDashboard=false), shows ⚡ Tab & 🤖 Agent at top and 🛡️ Observability & ⚙️ Project Settings at bottom', () => {
      const onOpenTabObservability = vi.fn()
      const onOpenProjectSettings = vi.fn()
      render(
        <RightTabActionSidebar
          open={false}
          onClose={vi.fn()}
          isDashboard={false}
          platform="slack"
          onOpenTabObservability={onOpenTabObservability}
          onOpenProjectSettings={onOpenProjectSettings}
        />
      )

      expect(screen.getByTestId('right-rail-tab-btn')).toBeTruthy()
      expect(screen.getByTestId('right-rail-tab-btn').textContent).toContain('⚡')
      expect(screen.getByTestId('right-rail-agent-btn')).toBeTruthy()
      expect(screen.queryByTestId('right-rail-dashboard-edit-btn')).toBeNull()
      const obsBtn = screen.getByTestId('right-rail-observability-btn')
      expect(obsBtn).toBeTruthy()

      fireEvent.click(obsBtn)
      expect(onOpenTabObservability).toHaveBeenCalledWith('security')

      const settingsBtn = screen.getByTestId('right-rail-project-settings-btn')
      expect(settingsBtn).toBeTruthy()
      fireEvent.click(settingsBtn)
      expect(onOpenProjectSettings).toHaveBeenCalledTimes(1)
    })

    it('on Generic Webview or null platform (isDashboard=false), shows 🌐 icon (not ⚡)', () => {
      render(
        <RightTabActionSidebar
          open={false}
          onClose={vi.fn()}
          isDashboard={false}
          platform={null}
          currentUrl="https://github.com/trending"
          onOpenTabObservability={vi.fn()}
        />
      )

      const tabBtn = screen.getByTestId('right-rail-tab-btn')
      expect(tabBtn.textContent).toContain('🌐')
      expect(tabBtn.textContent).not.toContain('⚡')
      expect(screen.getByTestId('right-rail-observability-btn')).toBeTruthy()
    })
  })

  describe('Expanded Right Sidebar: Available Actions Placement', () => {
    it('when platformControl is present (Slack), shows Platform Control followed by the 3 Observability buttons', () => {
      const onOpenTabObservability = vi.fn()
      const onPlatformControlClick = vi.fn()

      render(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          isDashboard={false}
          platform="slack"
          platformControl={{
            platform: 'slack',
            label: '⚙️ Slack Control Suite',
            onClick: onPlatformControlClick
          }}
          onOpenTabObservability={onOpenTabObservability}
        />
      )

      // Header Observability shortcut
      const headerObsBtn = screen.getByTestId('right-sidebar-observability-btn')
      expect(headerObsBtn).toBeTruthy()
      fireEvent.click(headerObsBtn)
      expect(onOpenTabObservability).toHaveBeenCalledWith('security', 'tab')

      // 1. Platform Control
      const controlBtn = screen.getByTestId('right-sidebar-platform-control-btn')
      expect(controlBtn).toBeTruthy()
      expect(controlBtn.textContent).toContain('Slack Control Suite')
      fireEvent.click(controlBtn)
      expect(onPlatformControlClick).toHaveBeenCalledTimes(1)

      // 2. All APIs & Endpoints
      const apisBtn = screen.getByTestId('right-sidebar-all-apis-btn')
      expect(apisBtn).toBeTruthy()
      fireEvent.click(apisBtn)
      expect(onOpenTabObservability).toHaveBeenCalledWith('apis', 'tab')

      // 3. All Caches & Storage Values
      const cachesBtn = screen.getByTestId('right-sidebar-all-caches-btn')
      expect(cachesBtn).toBeTruthy()
      fireEvent.click(cachesBtn)
      expect(onOpenTabObservability).toHaveBeenCalledWith('storage', 'tab')

      // 4. Current Tab Observability & Security
      const secBtn = screen.getByTestId('right-sidebar-tab-security-btn')
      expect(secBtn).toBeTruthy()
      fireEvent.click(secBtn)
      expect(onOpenTabObservability).toHaveBeenCalledWith('security', 'tab')
    })

    it('when NO platformControl is present (generic website), renders Available Actions with the 3 buttons directly below Info card', () => {
      const onOpenTabObservability = vi.fn()

      render(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          isDashboard={false}
          platform="web"
          currentUrl="https://github.com/trending"
          activeTabTitle="GitHub Trending"
          onOpenTabObservability={onOpenTabObservability}
        />
      )

      expect(screen.queryByTestId('right-sidebar-platform-control-btn')).toBeNull()
      expect(screen.getByTestId('right-sidebar-all-apis-btn')).toBeTruthy()
      expect(screen.getByTestId('right-sidebar-all-caches-btn')).toBeTruthy()
      expect(screen.getByTestId('right-sidebar-tab-security-btn')).toBeTruthy()
    })
  })

  describe('Centered TabObservabilityHubModal', () => {
    it('renders centered modal with 3 sidebar tabs and opens to specified initialTab', () => {
      const onClose = vi.fn()
      render(
        <TabObservabilityHubModal
          open={true}
          initialTab="storage"
          onClose={onClose}
          platform="slack"
          tabTitle="Acme Corp Workspace"
          partitionKey="persist:slack-test"
        />
      )

      expect(screen.getByTestId('tab-observability-hub-modal')).toBeTruthy()
      expect(screen.getByTestId('category-tab-apis')).toBeTruthy()
      expect(screen.getByTestId('category-tab-storage')).toBeTruthy()
      expect(screen.getByTestId('category-tab-security')).toBeTruthy()

      // Active subcomponent is storage
      expect(screen.getByTestId('tab-storage-section')).toBeTruthy()

      // Switch to apis
      fireEvent.click(screen.getByTestId('category-tab-apis'))
      expect(screen.getByTestId('tab-apis-section')).toBeTruthy()

      // Switch to security
      fireEvent.click(screen.getByTestId('category-tab-security'))
      expect(screen.getByTestId('tab-security-radar-section')).toBeTruthy()

      // Close button
      fireEvent.click(screen.getByTestId('close-tab-observability-btn'))
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('for generic web tab (platform=null), shows Web Platform label and 🌐 icon', () => {
      render(
        <TabObservabilityHubModal
          open={true}
          initialTab="apis"
          onClose={vi.fn()}
          platform={null}
          currentUrl="https://news.ycombinator.com"
          tabTitle="Hacker News"
        />
      )

      const title = screen.getByTestId('tab-observability-hub-modal')
      expect(title.textContent).toContain('Web Platform')
      expect(title.textContent).toContain('🌐')
    })
  })

  describe('Dual-Scope Architecture: Project Card Level vs Website/Tab Level', () => {
    it('in RightTabActionSidebar, bottom rail 🛡️ button triggers onOpenProjectObservability when provided', () => {
      const onOpenProjectObservability = vi.fn()
      const onOpenTabObservability = vi.fn()
      const onOpenProjectSettings = vi.fn()

      render(
        <RightTabActionSidebar
          open={false}
          onClose={vi.fn()}
          isDashboard={false}
          projectName="Ashutosh-testing"
          platform="whatsapp"
          onOpenProjectObservability={onOpenProjectObservability}
          onOpenTabObservability={onOpenTabObservability}
          onOpenProjectSettings={onOpenProjectSettings}
        />
      )

      const obsBtn = screen.getByTestId('right-rail-observability-btn')
      expect(obsBtn).toBeTruthy()
      expect(obsBtn.getAttribute('title')).toContain('Project Observability & Security')
      expect(obsBtn.getAttribute('title')).toContain('(Project Level)')
      expect(obsBtn.getAttribute('title')).toContain('Ashutosh-testing')

      const settingsBtn = screen.getByTestId('right-rail-project-settings-btn')
      expect(settingsBtn).toBeTruthy()
      expect(settingsBtn.getAttribute('title')).toContain('Project Card Settings')
      expect(settingsBtn.getAttribute('title')).toContain('Ashutosh-testing')

      fireEvent.click(obsBtn)
      expect(onOpenProjectObservability).toHaveBeenCalledTimes(1)
      expect(onOpenTabObservability).not.toHaveBeenCalled()
    })

    it('in TabObservabilityHubModal with scope="project", renders project header, subtitle and multiplatform source switcher pills', () => {
      const mockSources = [
        { id: 's1', kind: 'token' as const, platform: 'slack', workspaceId: 'ws-slack', role: 'client', status: 'connected' },
        { id: 's2', kind: 'browser' as const, platform: 'whatsapp', workspaceId: 'ws-wa', role: 'client', status: 'connected' },
        { id: 's3', kind: 'token' as const, platform: 'teams', workspaceId: 'ws-teams', role: 'client', status: 'connected' }
      ]

      render(
        <TabObservabilityHubModal
          open={true}
          scope="project"
          initialTab="apis"
          onClose={vi.fn()}
          projectName="Ashutosh-testing"
          companyName="Orbit Corp"
          projectSources={mockSources as any}
          projectCardId="card-ashutosh-01"
        />
      )

      const modal = screen.getByTestId('tab-observability-hub-modal')
      expect(modal.textContent).toContain('Ashutosh-testing · Project Observability & Developer Hub')
      expect(modal.textContent).toContain('Multiplatform developer observability across all sources configured on this project card')
      expect(modal.textContent).toContain('PROJECT LEVEL')

      // Multiplatform switcher pills
      const switcher = screen.getByTestId('project-multiplatform-switcher')
      expect(switcher).toBeTruthy()
      expect(screen.getByTestId('source-pill-all')).toBeTruthy()
      expect(screen.getByTestId('source-pill-slack')).toBeTruthy()
      expect(screen.getByTestId('source-pill-whatsapp')).toBeTruthy()
      expect(screen.getByTestId('source-pill-teams')).toBeTruthy()

      // Click WhatsApp pill
      fireEvent.click(screen.getByTestId('source-pill-whatsapp'))
      expect(screen.getByTestId('source-pill-whatsapp')).toBeTruthy()
    })

    it('in TabObservabilityHubModal with scope="tab", renders active tab title, subtitle and NO project source switcher', () => {
      render(
        <TabObservabilityHubModal
          open={true}
          scope="tab"
          initialTab="apis"
          onClose={vi.fn()}
          platform="whatsapp"
          tabTitle="WhatsApp Web"
          projectName="Ashutosh-testing"
          partitionKey="persist:card-ashutosh-01-whatsapp"
        />
      )

      const modal = screen.getByTestId('tab-observability-hub-modal')
      expect(modal.textContent).toContain('WhatsApp Web · Active Tab Observability & Network')
      expect(modal.textContent).toContain('Live API endpoints, cURL generation, cookies, and bot detection for this active webview')

      // Confirm project multiplatform switcher is NOT rendered in tab scope
      expect(screen.queryByTestId('project-multiplatform-switcher')).toBeNull()
    })

    it('pins the bottom 2 project-level buttons (🛡️ & ⚙️) across WhatsApp, Teams, Slack, Web, and Dashboard', () => {
      const onOpenProjObs = vi.fn()
      const onOpenProjSettings = vi.fn()

      const platforms = [
        { platform: 'whatsapp', isDashboard: false },
        { platform: 'teams', isDashboard: false },
        { platform: 'slack', isDashboard: false },
        { platform: 'web', isDashboard: false },
        { platform: 'dashboard', isDashboard: true }
      ]

      for (const { platform, isDashboard } of platforms) {
        const { unmount } = render(
          <RightTabActionSidebar
            open={false}
            onClose={vi.fn()}
            isDashboard={isDashboard}
            projectName="Ashutosh-testing"
            platform={platform}
            onOpenProjectObservability={onOpenProjObs}
            onOpenProjectSettings={onOpenProjSettings}
          />
        )

        const obsBtn = screen.getByTestId('right-rail-observability-btn')
        const settingsBtn = screen.getByTestId('right-rail-project-settings-btn')
        expect(obsBtn).toBeTruthy()
        expect(settingsBtn).toBeTruthy()

        fireEvent.click(obsBtn)
        fireEvent.click(settingsBtn)

        unmount()
      }

      expect(onOpenProjObs).toHaveBeenCalledTimes(5)
      expect(onOpenProjSettings).toHaveBeenCalledTimes(5)
    })

    it('expanded drawer Available Actions triggers onOpenTabObservability with scope="tab"', () => {
      const onOpenTabObs = vi.fn((_tab?: 'apis' | 'storage' | 'security', _scope?: 'tab' | 'project') => {})

      render(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          isDashboard={false}
          platform="whatsapp"
          onOpenTabObservability={onOpenTabObs}
        />
      )

      fireEvent.click(screen.getByTestId('right-sidebar-all-apis-btn'))
      expect(onOpenTabObs).toHaveBeenCalledWith('apis', 'tab')

      fireEvent.click(screen.getByTestId('right-sidebar-all-caches-btn'))
      expect(onOpenTabObs).toHaveBeenCalledWith('storage', 'tab')

      fireEvent.click(screen.getByTestId('right-sidebar-tab-security-btn'))
      expect(onOpenTabObs).toHaveBeenCalledWith('security', 'tab')
    })

    it('on Dashboard (isDashboard=true), expanded drawer header 🛡️ button calls onOpenProjectObservability', () => {
      const onOpenProjObs = vi.fn()
      const onOpenTabObs = vi.fn()

      render(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          isDashboard={true}
          projectName="Ashutosh-testing"
          onOpenProjectObservability={onOpenProjObs}
          onOpenTabObservability={onOpenTabObs}
        />
      )

      const headerObsBtn = screen.getByTestId('right-sidebar-observability-btn')
      fireEvent.click(headerObsBtn)

      expect(onOpenProjObs).toHaveBeenCalledTimes(1)
      expect(onOpenTabObs).not.toHaveBeenCalled()
    })

    it('in project scope, switching source pill to WhatsApp re-selects the first WhatsApp endpoint cleanly', () => {
      const mockSources = [
        { platform: 'slack', label: 'Slack', status: 'connected' },
        { platform: 'whatsapp', label: 'WhatsApp', status: 'connected' }
      ]

      render(
        <TabObservabilityHubModal
          open={true}
          scope="project"
          initialTab="apis"
          onClose={vi.fn()}
          projectName="Ashutosh-testing"
          projectSources={mockSources as any}
          projectCardId="card-ashutosh-01"
        />
      )

      // Initially All Sources uses Slack, first item is slack-read-conversations
      expect(screen.getByTestId('endpoint-item-slack-read-conversations')).toBeTruthy()

      // Switch to WhatsApp
      fireEvent.click(screen.getByTestId('source-pill-whatsapp'))

      // WhatsApp endpoint wa-read-messages is rendered and selected as active
      const waItem = screen.getByTestId('endpoint-item-wa-read-messages')
      expect(waItem).toBeTruthy()
      expect(waItem.getAttribute('style')).toContain('rgba(59, 130, 246, 0.18)')
    })
  })

  describe('TabApisSection: Live cURL, Category Filtering & Test Runner', () => {
    it('filters endpoints strictly by category (WRITE only shows WRITE, not UPDATE or DELETE)', async () => {
      render(
        <TabApisSection
          platform="slack"
          tabTitle="Engineering Slack"
          partitionKey="persist:slack-test"
        />
      )

      // Initial state: ALL shows all endpoints
      expect(screen.getByTestId('endpoint-item-slack-read-conversations')).toBeTruthy()
      expect(screen.getByTestId('endpoint-item-slack-write-post')).toBeTruthy()

      // Filter by WRITE: should only show chat.postMessage, not chat.update or chat.delete
      fireEvent.click(screen.getByTestId('filter-method-write'))
      expect(screen.getByTestId('endpoint-item-slack-write-post')).toBeTruthy()
      expect(screen.queryByTestId('endpoint-item-slack-read-conversations')).toBeNull()
      expect(screen.queryByTestId('endpoint-item-slack-update-chat')).toBeNull()
      expect(screen.queryByTestId('endpoint-item-slack-delete-chat')).toBeNull()

      // Filter by POLLING: should only show client.counts
      fireEvent.click(screen.getByTestId('filter-method-polling'))
      expect(screen.getByTestId('endpoint-item-slack-read-counts')).toBeTruthy()
      expect(screen.queryByTestId('endpoint-item-slack-write-post')).toBeNull()
    })

    it('generates authenticated cURL with Cookie: d=... and executes in-browser API test call', async () => {
      render(
        <TabApisSection
          platform="slack"
          tabTitle="Engineering Slack"
          partitionKey="persist:slack-test"
        />
      )

      // cURL preview container has d= cookie
      await waitFor(() => {
        const curlPreview = screen.getByTestId('curl-command-preview')
        expect(curlPreview.textContent).toContain('Cookie: d=xoxd-cookie-abcde')
      })

      // Copy cURL
      const copyBtn = screen.getByTestId('copy-curl-btn')
      fireEvent.click(copyBtn)
      expect(navigator.clipboard.writeText).toHaveBeenCalled()

      // Select WRITE endpoint
      fireEvent.click(screen.getByTestId('endpoint-item-slack-write-post'))

      // Payload editor is rendered for POST endpoint
      const editor = screen.getByTestId('api-payload-editor') as HTMLTextAreaElement
      expect(editor).toBeTruthy()
      fireEvent.change(editor, { target: { value: JSON.stringify({ channel: 'C01234', text: 'Custom test message' }) } })

      // Run / Replay API
      const runBtn = screen.getByTestId('execute-api-btn')
      expect(runBtn).toBeTruthy()
      fireEvent.click(runBtn)

      await waitFor(() => {
        expect(screen.getByTestId('api-execution-result')).toBeTruthy()
      })
      expect(screen.getByTestId('api-execution-result').textContent).toContain('HTTP 200')
      expect((window as any).api.network.executeRequest).toHaveBeenCalledWith(
        'persist:slack-test',
        expect.objectContaining({
          url: 'https://slack.com/api/chat.postMessage',
          method: 'POST'
        })
      )
    })
  })

  describe('TabStorageSection: Live Cookies & Hit Counters', () => {
    it('displays live cookies AND LocalStorage tokens when live cookies are present', async () => {
      render(
        <TabStorageSection
          platform="slack"
          tabTitle="Engineering Slack"
          partitionKey="persist:slack-test"
        />
      )

      expect(screen.getByTestId('tab-storage-section')).toBeTruthy()

      // Cookies from IPC
      await waitFor(() => {
        expect(screen.getByTestId('storage-row-d')).toBeTruthy()
      })

      const row = screen.getByTestId('storage-row-d')
      expect(row.textContent).toContain('Secure')
      expect(row.textContent).toContain('HttpOnly')
      expect(row.textContent).toContain('hits')

      // Switch to LocalStorage & Tokens subtab
      fireEvent.click(screen.getByTestId('storage-tab-local_storage'))

      // LocalStorage tokens MUST be present even when live cookies exist
      await waitFor(() => {
        expect(screen.getByTestId('storage-row-xoxc_client_token')).toBeTruthy()
      })
      expect(screen.getByTestId('storage-row-xoxc_client_token').textContent).toContain('localStorage')

      // Toggle reveal
      const revealBtn = screen.getByTestId('toggle-visibility-xoxc_client_token')
      expect(revealBtn.textContent).toBe('Reveal')
      fireEvent.click(revealBtn)
      expect(revealBtn.textContent).toBe('Hide')

      // Copy storage
      const copyBtn = screen.getByTestId('copy-storage-xoxc_client_token')
      fireEvent.click(copyBtn)
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('xoxc-client-67890')
    })
  })

  describe('TabSecurityRadarSection: 4-Factor Ban Risk Radar & Call Breakdown', () => {
    it('computes 4-factor ban risk analysis, call volume breakdown, and endpoint frequencies', async () => {
      render(
        <TabSecurityRadarSection
          platform="slack"
          tabTitle="Engineering Slack"
          partitionKey="persist:slack-test"
          connectionStatus="Connected"
        />
      )

      expect(screen.getByTestId('tab-security-radar-section')).toBeTruthy()
      expect(screen.getByTestId('radar-risk-level-badge')).toBeTruthy()
      await waitFor(() => {
        expect(screen.getByTestId('radar-risk-level-badge').textContent).toContain('Safe & Undetected')
      })
      expect(screen.getByTestId('radar-score-pill').textContent).toContain('/ 100')

      // 4 Metrics
      expect(screen.getByTestId('metric-total-calls')).toBeTruthy()
      expect(screen.getByTestId('metric-polling-calls')).toBeTruthy()
      expect(screen.getByTestId('metric-agent-writes')).toBeTruthy()
      expect(screen.getByTestId('metric-user-reads')).toBeTruthy()

      // 4 Factors
      expect(screen.getByTestId('risk-factor-row-0')).toBeTruthy()
      expect(screen.getByTestId('risk-factor-row-1')).toBeTruthy()
      expect(screen.getByTestId('risk-factor-row-2')).toBeTruthy()
      expect(screen.getByTestId('risk-factor-row-3')).toBeTruthy()

      // Endpoint Call Frequency breakdown table
      expect(screen.getByTestId('endpoint-frequencies-table')).toBeTruthy()
      expect(screen.getByTestId('endpoint-freq-row-0')).toBeTruthy()
    })

    it('detects high ban risk when rapid polling (<5s) is captured', async () => {
      ;(window as any).api.network.getRequests = vi.fn().mockResolvedValue([
        {
          id: 'req-rapid-1',
          partitionKey: 'persist:slack-test',
          method: 'GET',
          url: 'https://slack.com/api/client.counts',
          pathname: '/api/client.counts',
          statusCode: 200,
          timestamp: Date.now() - 3000,
          isPolling: true,
          pollIntervalSeconds: 2 // rapid < 5s!
        },
        {
          id: 'req-rapid-2',
          partitionKey: 'persist:slack-test',
          method: 'GET',
          url: 'https://slack.com/api/client.counts',
          pathname: '/api/client.counts',
          statusCode: 200,
          timestamp: Date.now(),
          isPolling: true,
          pollIntervalSeconds: 3 // rapid < 5s!
        }
      ])

      render(
        <TabSecurityRadarSection
          platform="slack"
          tabTitle="Engineering Slack"
          partitionKey="persist:slack-test"
          connectionStatus="Connected"
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('risk-factor-row-0').textContent).toContain('DANGER')
      })
      expect(screen.getByTestId('risk-factor-row-0').textContent).toContain('Rapid interval (<5s) detected')
    })
  })
})
