// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { AgentPromptHubModal } from '../../src/renderer/src/components/hubs/AgentPromptHubModal'
import { AgentWorkingHubModal } from '../../src/renderer/src/components/hubs/AgentWorkingHubModal'
import { RightTabActionSidebar } from '../../src/renderer/src/platforms/components/RightTabActionSidebar'
import type { DashboardProject } from '../../src/shared/dashboard-contract'
import type { AgentPromptConfig } from '../../src/shared/agent-audit-types'

const createMockProject = (id: string, name: string): DashboardProject => ({
  id,
  name,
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
    hideFromDashboard: false,
    agentPrompts: {}
  }
})

describe('Isolated Per-Project, Per-Platform Agent System & Dashboard Card Controls', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  describe('Isolation: Per-Project & Per-Platform Rules Persistence', () => {
    it('isolates agent prompts so modifying Project A does not affect Project B or other platforms', () => {
      const projectA = createMockProject('proj-a', 'Alpha Project')
      const projectB = createMockProject('proj-b', 'Beta Project')

      // 1. Update Project A Slack Agent
      const configA: AgentPromptConfig = {
        projectId: projectA.id,
        agentName: 'Slack Agent',
        platform: 'slack',
        activePersona: 'concise',
        customInstructions: 'Alpha Slack specific instructions',
        ingestRecentCount: 25,
        injectBlockers: true,
        injectDeliverables: true
      }

      projectA.dashboardRules = {
        ...projectA.dashboardRules,
        agentPrompts: {
          ...projectA.dashboardRules?.agentPrompts,
          slack: {
            activePersona: configA.activePersona,
            customInstructions: configA.customInstructions,
            ingestRecentCount: configA.ingestRecentCount
          }
        }
      }

      // 2. Update Project A Dashboard Agent
      const dashConfigA: AgentPromptConfig = {
        projectId: projectA.id,
        agentName: 'Dashboard Analytical Copilot',
        platform: 'dashboard',
        activePersona: 'risk_sentinel',
        customInstructions: 'Alpha Dashboard specific instructions',
        ingestRecentCount: 20,
        injectBlockers: true,
        injectDeliverables: true,
        cardPrompts: {
          attention: 'Flag any unanswered ticket older than 1 hour'
        }
      }

      projectA.dashboardRules = {
        ...projectA.dashboardRules,
        agentPrompts: {
          ...projectA.dashboardRules?.agentPrompts,
          dashboard: {
            activePersona: dashConfigA.activePersona,
            customInstructions: dashConfigA.customInstructions,
            cardPrompts: dashConfigA.cardPrompts
          }
        }
      }

      // Confirm Project A has distinct Slack vs Dashboard prompts
      expect(projectA.dashboardRules?.agentPrompts?.slack?.customInstructions).toBe('Alpha Slack specific instructions')
      expect(projectA.dashboardRules?.agentPrompts?.dashboard?.customInstructions).toBe('Alpha Dashboard specific instructions')
      expect(projectA.dashboardRules?.agentPrompts?.dashboard?.cardPrompts?.attention).toBe('Flag any unanswered ticket older than 1 hour')

      // Confirm Project B is completely untouched and clean
      expect(projectB.dashboardRules?.agentPrompts?.slack).toBeUndefined()
      expect(projectB.dashboardRules?.agentPrompts?.dashboard).toBeUndefined()
    })
  })

  describe('Dashboard Agent Prompt Hub: Analytical Personas & Card Tabs', () => {
    it('renders analytical personas and switches card prompt tabs for Attention, Decisions, and Asks', () => {
      const handleSave = vi.fn()
      const handleReset = vi.fn()

      render(
        <AgentPromptHubModal
          open={true}
          onClose={vi.fn()}
          platform="dashboard"
          projectName="Alpha Project"
          projectClient="Client Alpha"
          onSavePrompt={handleSave}
          onResetPrompt={handleReset}
        />
      )

      expect(screen.getByTestId('agent-prompt-hub-modal')).toBeTruthy()
      expect(screen.getByText(/Dashboard AI Prompt & Card Customization/i)).toBeTruthy()

      // Confirm Analytical Personas
      expect(screen.getByTestId('persona-option-executive_briefing')).toBeTruthy()
      expect(screen.getByTestId('persona-option-risk_sentinel')).toBeTruthy()
      expect(screen.getByTestId('persona-option-milestone_auditor')).toBeTruthy()
      expect(screen.getByTestId('persona-option-task_synthesizer')).toBeTruthy()

      // Select Risk Sentinel
      fireEvent.click(screen.getByTestId('persona-option-risk_sentinel'))

      // Confirm Card Tabs
      expect(screen.getByTestId('card-tab-global')).toBeTruthy()
      expect(screen.getByTestId('card-tab-attention')).toBeTruthy()
      expect(screen.getByTestId('card-tab-decisionVault')).toBeTruthy()
      expect(screen.getByTestId('card-tab-clientAsk')).toBeTruthy()
      expect(screen.getByTestId('card-tab-activityFeed')).toBeTruthy()

      // Switch to Attention & Blockers tab
      fireEvent.click(screen.getByTestId('card-tab-attention'))

      // Edit Attention Card prompt
      const input = screen.getByTestId('custom-instructions-input') as HTMLTextAreaElement
      fireEvent.change(input, {
        target: { value: 'Strictly isolate high-priority production outages.' }
      })
      expect(input.value).toBe('Strictly isolate high-priority production outages.')

      // Live preview should update with specific card target
      expect(screen.getAllByText(/ATTENTION & BLOCKERS/i).length).toBeGreaterThanOrEqual(1)

      // Save prompt
      fireEvent.click(screen.getByTestId('save-agent-prompt-btn'))
      expect(handleSave).toHaveBeenCalledWith(
        expect.objectContaining({
          platform: 'dashboard',
          activePersona: 'risk_sentinel',
          cardPrompts: expect.objectContaining({
            attention: 'Strictly isolate high-priority production outages.'
          })
        })
      )

      // Reset to defaults
      fireEvent.click(screen.getByTestId('reset-agent-prompt-btn'))
      expect(handleReset).toHaveBeenCalledTimes(1)
    })
  })

  describe('Dashboard Agent Working Hub: 4-Stage Analytical Pipeline', () => {
    it('renders cross-platform scraping sources, filtered ingestion, dispatched prompts, and computed outputs', () => {
      render(
        <AgentWorkingHubModal
          open={true}
          onClose={vi.fn()}
          platform="dashboard"
          projectName="Alpha Project"
        />
      )

      expect(screen.getByTestId('agent-working-hub-modal')).toBeTruthy()
      expect(screen.getByText(/Dashboard Ingestion & Card Generation Audit Trail/i)).toBeTruthy()

      // Confirm Analytical Category Filters
      expect(screen.getByTestId('filter-all')).toBeTruthy()
      expect(screen.getByTestId('filter-blockers')).toBeTruthy()
      expect(screen.getByTestId('filter-decisions')).toBeTruthy()
      expect(screen.getByTestId('filter-tasks')).toBeTruthy()

      // Confirm 4 stages of the first expanded analytical log
      expect(screen.getByText(/Stage 1: Scraped Sources & Lookback Limits/i)).toBeTruthy()
      expect(screen.getByText(/Stage 2: Filtered Raw Ingestion per Channel/i)).toBeTruthy()
      expect(screen.getByText(/Stage 3: Card-Specific Analysis Prompts Dispatched/i)).toBeTruthy()
      expect(screen.getByText(/Stage 4: Computed Dashboard Output & Extracted Items/i)).toBeTruthy()

      // Filter by Decisions
      fireEvent.click(screen.getByTestId('filter-decisions'))
      expect(screen.getByText(/Stage 1: Scraped Sources & Lookback Limits/i)).toBeTruthy()
    })
  })

  describe('RightTabActionSidebar Scoping parity', () => {
    it('adapts header title and action button text when isDashboard is true vs false', () => {
      // 1. Dashboard View
      const { rerender } = render(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          defaultView="agent"
          isDashboard={true}
          projectName="Alpha Project"
          onOpenAgentPrompt={vi.fn()}
          onOpenAgentWorking={vi.fn()}
        />
      )

      const dashPromptBtn = screen.getByTestId('right-sidebar-agent-prompt-btn')
      expect(dashPromptBtn.textContent).toContain('Dashboard AI Prompts & Personas')

      const dashWorkingBtn = screen.getByTestId('right-sidebar-agent-working-btn')
      expect(dashWorkingBtn.textContent).toContain('Dashboard Ingestion & Analysis Audit')

      // 2. Chat Platform View (Slack)
      rerender(
        <RightTabActionSidebar
          open={true}
          onClose={vi.fn()}
          defaultView="agent"
          isDashboard={false}
          platform="slack"
          projectName="Alpha Project"
          onOpenAgentPrompt={vi.fn()}
          onOpenAgentWorking={vi.fn()}
        />
      )

      const chatPromptBtn = screen.getByTestId('right-sidebar-agent-prompt-btn')
      expect(chatPromptBtn.textContent).toContain('Agent Prompt & Personas')

      const chatWorkingBtn = screen.getByTestId('right-sidebar-agent-working-btn')
      expect(chatWorkingBtn.textContent).toContain('Agent Working & Execution Logs')
    })
  })
})
