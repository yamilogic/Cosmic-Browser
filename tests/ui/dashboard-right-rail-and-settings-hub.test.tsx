// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { RightTabActionSidebar } from '../../src/renderer/src/platforms/components/RightTabActionSidebar'
import { DashboardSettingsHubView } from '../../src/renderer/src/components/hubs/DashboardSettingsHubView'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

describe('Right Rail Scoping, Clean Header, and Centered Dashboard Settings Hub', () => {
  afterEach(cleanup)

  const mockProject: DashboardProject = {
    id: 'proj-1',
    name: 'Freelancer-Card-01',
    clientName: 'Client-Omega',
    profileId: 'prof-1',
    teamId: 'team-1',
    appId: 'slack',
    tokenSource: 'oauth',
    monitors: [],
    cardType: 'freelance',
    createdAt: '',
    dashboardRules: {
      platforms: { slack: 'on' },
      hideFromDashboard: false
    }
  }

  const mockProject2: DashboardProject = {
    id: 'proj-2',
    name: 'Internal-Design-System',
    clientName: 'In-House',
    profileId: 'prof-1',
    teamId: 'team-2',
    appId: 'slack',
    tokenSource: 'oauth',
    monitors: [],
    cardType: 'freelance',
    createdAt: '',
    dashboardRules: {
      hideFromDashboard: true
    }
  }

  describe('RightTabActionSidebar Header & Collapsed Rail', () => {
    it('when expanded, removes redundant dual-tab switcher buttons and shows active title', () => {
      const { container } = render(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          defaultView="tab"
          activeTabTitle="Project Overview"
          platform="slack"
        />
      )

      // Confirm dual-tab pill buttons are NOT rendered
      expect(screen.queryByTestId('right-sidebar-tab-view-btn')).toBeNull()
      expect(screen.queryByTestId('right-sidebar-agent-view-btn')).toBeNull()

      // Confirm single active title and close button are rendered
      const headerTitle = container.querySelector('.right-sidebar-header-title')
      expect(headerTitle).toBeTruthy()
      expect(headerTitle?.textContent).toContain('Project Overview')
      expect(screen.getByRole('button', { name: /close sidebar/i })).toBeTruthy()
    })

    it('when collapsed on standard page or Slack/Teams (isDashboard=false), shows symmetrical rail with observability and project settings at bottom', () => {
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

    it('when collapsed on Dashboard (isDashboard=true), shows Dashboard Edit at top and Observability + Project Settings at bottom', () => {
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
          platform="slack"
        />
      )

      expect(screen.getByTestId('right-rail-tab-btn')).toBeTruthy()
      expect(screen.getByTestId('right-rail-agent-btn')).toBeTruthy()
      const editBtn = screen.getByTestId('right-rail-dashboard-edit-btn')
      expect(editBtn).toBeTruthy()
      fireEvent.click(editBtn)
      expect(onOpenDashboardEdit).toHaveBeenCalledTimes(1)

      const obsBtn = screen.getByTestId('right-rail-observability-btn')
      expect(obsBtn).toBeTruthy()
      fireEvent.click(obsBtn)
      expect(onOpenTabObservability).toHaveBeenCalledWith('security')

      const settingsBtn = screen.getByTestId('right-rail-project-settings-btn')
      expect(settingsBtn).toBeTruthy()
      fireEvent.click(settingsBtn)
      expect(onOpenProjectSettings).toHaveBeenCalledTimes(1)
    })
  })

  describe('Centered DashboardSettingsHubView', () => {
    it('renders as a centered dialog modal scoped to the current project with 4 sidebar categories', () => {
      const onClose = vi.fn()
      const onToggleCardVisibility = vi.fn()
      const onUpdateProjectRules = vi.fn()

      render(
        <DashboardSettingsHubView
          open={true}
          onClose={onClose}
          projects={[mockProject, mockProject2]}
          activeProject={mockProject}
          onToggleCardVisibility={onToggleCardVisibility}
          onUpdateProjectRules={onUpdateProjectRules}
        />
      )

      // Dialog container exists
      const dialog = screen.getByRole('dialog')
      expect(dialog).toBeTruthy()

      // Scoped strictly to mockProject (Freelancer-Card-01 and Client-Omega)
      expect(screen.getByText('Freelancer-Card-01')).toBeTruthy()
      expect(screen.getByText('Client-Omega')).toBeTruthy()
      // Does NOT show the other project in a switcher deck
      expect(screen.queryByText('Internal-Design-System')).toBeNull()

      // Inner sidebar categories
      expect(screen.getByTestId('category-tab-cards')).toBeTruthy()
      expect(screen.getByTestId('category-tab-chats')).toBeTruthy()
      expect(screen.getByTestId('category-tab-agents')).toBeTruthy()
      expect(screen.getByTestId('category-tab-rules')).toBeTruthy()

      // Default active tab is 'cards'
      expect(screen.getByText(/Activity Stream & Timeline Feed/i)).toBeTruthy()
      expect(screen.getByText(/Attention & Urgent Blockers/i)).toBeTruthy()
      expect(screen.getByText(/Decision Vault & Milestones/i)).toBeTruthy()

      // Switch to 'chats' tab
      fireEvent.click(screen.getByTestId('category-tab-chats'))
      expect(screen.getByText(/Slack Stream Ingestion/i)).toBeTruthy()
      expect(screen.getByText(/Microsoft Teams Ingestion/i)).toBeTruthy()
      expect(screen.getByText(/WhatsApp Web Ingestion/i)).toBeTruthy()

      // Toggle a chat rule: e.g. set slack to 'off' (hide)
      const hideSlackBtn = screen.getByTestId('platform-rule-slack-hide')
      expect(hideSlackBtn).toBeTruthy()
      fireEvent.click(hideSlackBtn)
      expect(onUpdateProjectRules).toHaveBeenCalledWith('proj-1', expect.objectContaining({
        platforms: expect.objectContaining({ slack: 'off' })
      }))

      // Switch to 'rules' tab and test card visibility master toggle
      fireEvent.click(screen.getByTestId('category-tab-rules'))
      const toggleVisibilityBtn = screen.getByTestId(`toggle-card-visibility-${mockProject.id}`)
      expect(toggleVisibilityBtn).toBeTruthy()
      fireEvent.click(toggleVisibilityBtn)
      expect(onToggleCardVisibility).toHaveBeenCalledWith('proj-1', true) // toggled to hide

      // Test Close button
      const closeBtn = screen.getByTitle(/Close Dashboard Settings/i)
      fireEvent.click(closeBtn)
      expect(onClose).toHaveBeenCalledTimes(1)

      // Test Escape key closes modal
      fireEvent.keyDown(window, { key: 'Escape' })
      expect(onClose).toHaveBeenCalledTimes(2)
    })
  })
})
