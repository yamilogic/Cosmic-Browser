// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { FreshStartOnboardingModal } from '../../src/renderer/src/components/dashboard/FreshStartOnboardingModal'

describe('FreshStartOnboardingModal (3-Step Setup)', () => {
  const mockCreateCompany = vi.fn()
  const mockCreateAndAuthProfile = vi.fn()
  const mockLoadProfiles = vi.fn()
  const mockSaveAiSettings = vi.fn()
  const mockTestAi = vi.fn()
  const mockOnComplete = vi.fn()
  const mockSetActiveCompany = vi.fn()
  const mockSetToast = vi.fn()

  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()

    mockCreateCompany.mockResolvedValue({
      id: 'comp-123',
      name: 'Acme Global',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      globalSettings: { observabilityConfig: { retentionDays: 30, enabled: true } }
    })

    mockCreateAndAuthProfile.mockResolvedValue(undefined)
    mockLoadProfiles.mockResolvedValue(undefined)
    mockSaveAiSettings.mockResolvedValue({
      global: { provider: 'nvidia-nim', hasKey: true, apiKeyMask: '••••9999' },
      project: null,
      effective: { chatModel: 'nvidia/model', embeddingModel: 'embed', apiKeyMask: '••••9999' }
    })
    mockTestAi.mockResolvedValue({ ok: true, models: 15 })

    // Setup window.api mocks
    window.api = {
      ...(window.api || {}),
      company: {
        create: mockCreateCompany
      } as any,
      dashboard: {
        saveAiSettings: mockSaveAiSettings,
        testAi: mockTestAi
      } as any
    } as any
  })

  afterEach(() => {
    cleanup()
  })

  it('renders Step 1 Company on initial render and advances to Step 2 upon company submission', async () => {
    render(
      <FreshStartOnboardingModal
        open={true}
        onComplete={mockOnComplete}
        setActiveCompany={mockSetActiveCompany}
        handleCreateAndAuthProfile={mockCreateAndAuthProfile}
        loadProfiles={mockLoadProfiles}
        setToast={mockSetToast}
      />
    )

    expect(screen.getByText('🏢 Create Your Company')).toBeTruthy()
    const companyInput = screen.getByPlaceholderText(/e\.g\. Acme Studio/i)
    const submitBtn = screen.getByRole('button', { name: /Continue to Profile/i })

    // Initially button disabled if empty
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true)

    fireEvent.change(companyInput, { target: { value: 'Acme Global' } })
    expect((submitBtn as HTMLButtonElement).disabled).toBe(false)

    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(mockCreateCompany).toHaveBeenCalledWith('Acme Global')
      expect(mockSetActiveCompany).toHaveBeenCalled()
      expect(screen.getByText('👤 Create Your First Profile')).toBeTruthy()
    })
  })

  it('allows going back from Step 2 to Step 1', async () => {
    render(
      <FreshStartOnboardingModal
        open={true}
        onComplete={mockOnComplete}
        setActiveCompany={mockSetActiveCompany}
        handleCreateAndAuthProfile={mockCreateAndAuthProfile}
        loadProfiles={mockLoadProfiles}
        setToast={mockSetToast}
      />
    )

    // Move to step 2
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Acme Studio/i), {
      target: { value: 'Acme Global' }
    })
    fireEvent.click(screen.getByRole('button', { name: /Continue to Profile/i }))

    await waitFor(() => {
      expect(screen.getByText('👤 Create Your First Profile')).toBeTruthy()
    })

    // Click back button
    fireEvent.click(screen.getByRole('button', { name: /← Back/i }))
    expect(screen.getByText('🏢 Create Your Company')).toBeTruthy()
  })

  it('submits Step 2 Profile and advances to Step 3 AI configuration', async () => {
    render(
      <FreshStartOnboardingModal
        open={true}
        onComplete={mockOnComplete}
        setActiveCompany={mockSetActiveCompany}
        handleCreateAndAuthProfile={mockCreateAndAuthProfile}
        loadProfiles={mockLoadProfiles}
        setToast={mockSetToast}
      />
    )

    // Complete Step 1
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Acme Studio/i), {
      target: { value: 'Acme Global' }
    })
    fireEvent.click(screen.getByRole('button', { name: /Continue to Profile/i }))

    await waitFor(() => {
      expect(screen.getByText('👤 Create Your First Profile')).toBeTruthy()
    })

    // Step 2 inputs
    const profileNameInput = screen.getByPlaceholderText(/e\.g\. Work Profile/i)
    const emailInput = screen.getByPlaceholderText('name@gmail.com')

    fireEvent.change(profileNameInput, { target: { value: 'Ashutosh Main' } })
    fireEvent.change(emailInput, { target: { value: 'ashutosh@gmail.com' } })

    const continueBtn = screen.getByRole('button', { name: /Continue to AI Setup/i })
    fireEvent.click(continueBtn)

    await waitFor(() => {
      expect(mockCreateAndAuthProfile).toHaveBeenCalledWith(
        'Ashutosh Main',
        'ashutosh@gmail.com',
        'individual'
      )
      expect(mockLoadProfiles).toHaveBeenCalled()
      expect(screen.getByText('⚡ Global NVIDIA NIM API Key')).toBeTruthy()
    })
  })

  it('allows saving NVIDIA NIM API key in Step 3 and completes onboarding', async () => {
    render(
      <FreshStartOnboardingModal
        open={true}
        onComplete={mockOnComplete}
        setActiveCompany={mockSetActiveCompany}
        handleCreateAndAuthProfile={mockCreateAndAuthProfile}
        loadProfiles={mockLoadProfiles}
        setToast={mockSetToast}
      />
    )

    // Advance to Step 3
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Acme Studio/i), {
      target: { value: 'Acme Global' }
    })
    fireEvent.click(screen.getByRole('button', { name: /Continue to Profile/i }))

    await waitFor(() => screen.getByPlaceholderText('name@gmail.com'))
    fireEvent.change(screen.getByPlaceholderText('name@gmail.com'), {
      target: { value: 'user@gmail.com' }
    })
    fireEvent.click(screen.getByRole('button', { name: /Continue to AI Setup/i }))

    await waitFor(() => screen.getByPlaceholderText('nvapi-…'))

    const keyInput = screen.getByPlaceholderText('nvapi-…')
    fireEvent.change(keyInput, { target: { value: 'nvapi-valid-token-1234' } })

    const finishBtn = screen.getByRole('button', { name: /Save & Finish/i })
    fireEvent.click(finishBtn)

    await waitFor(() => {
      expect(mockSaveAiSettings).toHaveBeenCalledWith({ apiKey: 'nvapi-valid-token-1234' })
      expect(mockTestAi).toHaveBeenCalled()
      expect(localStorage.getItem('onboardingDone')).toBe('1')
      expect(mockOnComplete).toHaveBeenCalled()
    })
  })

  it('allows skipping Step 3 and still completes onboarding to unlock the app', async () => {
    render(
      <FreshStartOnboardingModal
        open={true}
        onComplete={mockOnComplete}
        setActiveCompany={mockSetActiveCompany}
        handleCreateAndAuthProfile={mockCreateAndAuthProfile}
        loadProfiles={mockLoadProfiles}
        setToast={mockSetToast}
      />
    )

    // Advance to Step 3
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Acme Studio/i), {
      target: { value: 'Acme Global' }
    })
    fireEvent.click(screen.getByRole('button', { name: /Continue to Profile/i }))

    await waitFor(() => screen.getByPlaceholderText('name@gmail.com'))
    fireEvent.change(screen.getByPlaceholderText('name@gmail.com'), {
      target: { value: 'user@gmail.com' }
    })
    fireEvent.click(screen.getByRole('button', { name: /Continue to AI Setup/i }))

    await waitFor(() => screen.getByText('Skip for now'))

    const skipBtn = screen.getByRole('button', { name: 'Skip for now' })
    fireEvent.click(skipBtn)

    expect(mockSaveAiSettings).not.toHaveBeenCalled()
    expect(localStorage.getItem('onboardingDone')).toBe('1')
    expect(mockOnComplete).toHaveBeenCalled()
  })
})
