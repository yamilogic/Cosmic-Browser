// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { RightTabActionSidebar } from '../../src/renderer/src/platforms/components/RightTabActionSidebar'
import { AgentPromptHubModal } from '../../src/renderer/src/components/hubs/AgentPromptHubModal'
import { AgentWorkingHubModal } from '../../src/renderer/src/components/hubs/AgentWorkingHubModal'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

const mockProject: DashboardProject = {
  id: 'proj-1',
  name: 'Alpha Project',
  teamName: 'Alpha Team',
  clientName: 'Client Alpha',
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

describe('Agent Hubs and Sidebar Action Buttons', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  describe('RightTabActionSidebar Agent Buttons', () => {
    it('renders Agent Prompt and Agent Working buttons when expanded to agent view', () => {
      const handleOpenPrompt = vi.fn()
      const handleOpenWorking = vi.fn()

      render(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          defaultView="agent"
          platform="slack"
          projectName={mockProject.name}
          onOpenAgentPrompt={handleOpenPrompt}
          onOpenAgentWorking={handleOpenWorking}
        />
      )

      const promptBtn = screen.getByTestId('right-sidebar-agent-prompt-btn')
      expect(promptBtn).toBeTruthy()
      expect(promptBtn.textContent).toContain('Agent Prompt & Personas')

      const workingBtn = screen.getByTestId('right-sidebar-agent-working-btn')
      expect(workingBtn).toBeTruthy()
      expect(workingBtn.textContent).toContain('Agent Working & Execution Logs')

      fireEvent.click(promptBtn)
      expect(handleOpenPrompt).toHaveBeenCalledTimes(1)

      fireEvent.click(workingBtn)
      expect(handleOpenWorking).toHaveBeenCalledTimes(1)
    })
  })

  describe('AgentPromptHubModal', () => {
    it('renders centered modal, allows selecting personas, and editing custom prompt', () => {
      const handleClose = vi.fn()
      const handleSave = vi.fn()

      render(
        <AgentPromptHubModal
          open={true}
          onClose={handleClose}
          projectName={mockProject.name}
          projectClient={mockProject.clientName}
          platform="slack"
          onSavePrompt={handleSave}
        />
      )

      expect(screen.getByTestId('agent-prompt-hub-modal')).toBeTruthy()
      expect(screen.getByRole('heading', { name: /Agent Prompt/i })).toBeTruthy()

      // Persona selector
      const concisePersona = screen.getByTestId('persona-option-concise')
      expect(concisePersona).toBeTruthy()
      fireEvent.click(concisePersona)

      // Custom prompt textarea
      const promptInput = screen.getByTestId('custom-instructions-input') as HTMLTextAreaElement
      fireEvent.change(promptInput, {
        target: { value: 'Always include Jira ticket link when replying.' }
      })
      expect(promptInput.value).toBe('Always include Jira ticket link when replying.')

      // Assembled preview should update in preview pre block
      expect(screen.getAllByText(/Always include Jira ticket link when replying./i).length).toBeGreaterThanOrEqual(2)

      // Save button
      const saveBtn = screen.getByTestId('save-agent-prompt-btn')
      fireEvent.click(saveBtn)
      expect(handleSave).toHaveBeenCalledWith(
        expect.objectContaining({
          activePersona: 'concise',
          customInstructions: 'Always include Jira ticket link when replying.'
        })
      )
    })
  })

  describe('AgentWorkingHubModal', () => {
    it('renders 4-stage pipeline execution logs and allows category filtering', () => {
      const handleClose = vi.fn()

      render(
        <AgentWorkingHubModal
          open={true}
          onClose={handleClose}
          projectName={mockProject.name}
          projectClient={mockProject.clientName}
          platform="slack"
        />
      )

      expect(screen.getByTestId('agent-working-hub-modal')).toBeTruthy()
      expect(screen.getByRole('heading', { name: /Agent Working/i })).toBeTruthy()

      // Stages should be rendered for the expanded first log
      expect(screen.getByText(/Stage 1: Inbound Client Message/i)).toBeTruthy()
      expect(screen.getByText(/Stage 2: Context Factors/i)).toBeTruthy()
      expect(screen.getByText(/Stage 3: Combined Dispatched Prompt/i)).toBeTruthy()
      expect(screen.getByText(/Stage 4: Agent Response Sent/i)).toBeTruthy()

      // Test category filtering
      const autoReplyFilter = screen.getByTestId('filter-auto_reply')
      fireEvent.click(autoReplyFilter)

      // DMs filter
      const dmFilter = screen.getByTestId('filter-dm')
      fireEvent.click(dmFilter)

      // Search input
      const searchInput = screen.getByPlaceholderText(/Search triggers or replies/i) as HTMLInputElement
      fireEvent.change(searchInput, { target: { value: 'staging' } })
      expect(searchInput.value).toBe('staging')
    })
  })
})
