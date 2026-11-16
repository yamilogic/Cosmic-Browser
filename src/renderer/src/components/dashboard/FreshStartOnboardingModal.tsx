import React, { useState } from 'react'
import type { Company } from '../../../../shared/company-contract'

export interface FreshStartOnboardingModalProps {
  open: boolean
  onComplete: () => void
  activeCompany?: Company | null
  setActiveCompany?: (c: Company) => void
  handleCreateAndAuthProfile: (
    displayName: string,
    targetEmail: string,
    mode?: 'under_global' | 'individual' | 'both',
    forceReauth?: boolean
  ) => Promise<void>
  loadProfiles: () => Promise<void>
  setToast?: (msg: string | null) => void
}

export const FreshStartOnboardingModal: React.FC<FreshStartOnboardingModalProps> = ({
  open,
  onComplete,
  setActiveCompany,
  handleCreateAndAuthProfile,
  loadProfiles,
  setToast
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [companyName, setCompanyName] = useState('')
  const [profileName, setProfileName] = useState('')
  const [profileEmail, setProfileEmail] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  // Step 1: Create Company
  const handleCompanySubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const name = companyName.trim()
    if (!name) {
      setError('Please enter a company name.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const created = await window.api.company.create(name)
      setActiveCompany?.(created)
      setToast?.(`Company "${name}" created!`)
      setStep(2)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not create company')
    } finally {
      setLoading(false)
    }
  }

  // Step 2: Create Profile
  const handleProfileSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const email = profileEmail.trim()
    if (!email) {
      setError('Please enter a Google email.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const dispName = profileName.trim() || email.split('@')[0] || 'Main Profile'
      await handleCreateAndAuthProfile(dispName, email, 'individual')
      await loadProfiles()
      setToast?.(`Profile "${dispName}" ready!`)
      setStep(3)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not set up profile')
    } finally {
      setLoading(false)
    }
  }

  // Step 3: NVIDIA NIM API Key
  const handleAiKeySubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const key = apiKey.trim()
    if (!key) {
      handleFinish()
      return
    }
    setError(null)
    setLoading(true)
    try {
      await window.api.dashboard.saveAiSettings({ apiKey: key })
      try {
        await window.api.dashboard.testAi()
      } catch {
        // Soft test connection; don't block completion if offline
      }
      setToast?.('Global NVIDIA NIM API Key saved!')
      handleFinish()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save API key')
    } finally {
      setLoading(false)
    }
  }

  const handleFinish = (): void => {
    localStorage.setItem('onboardingDone', '1')
    onComplete()
  }

  return (
    <div className="onboarding-backdrop" data-testid="fresh-start-onboarding-modal">
      <div
        className="onboarding-card"
        style={{
          width: 'min(480px, 95vw)',
          padding: '24px',
          background: 'var(--surface, #1e222d)',
          borderRadius: '14px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.5)',
          border: '1px solid var(--border, #333a4d)'
        }}
      >
        {/* Step Indicator */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px',
            borderBottom: '1px solid var(--border-soft, #2a3040)',
            paddingBottom: '12px'
          }}
        >
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: step === 1 ? 'var(--accent, #6366f1)' : '#10b981',
                color: '#fff',
                fontSize: '12px',
                fontWeight: 700
              }}
            >
              1
            </span>
            <span style={{ fontSize: '12px', fontWeight: 600, color: step === 1 ? 'var(--text)' : 'var(--text-muted)' }}>
              Company
            </span>
          </div>

          <div style={{ width: '20px', height: '1px', background: 'var(--border-soft, #2a3040)' }} />

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: step === 2 ? 'var(--accent, #6366f1)' : step > 2 ? '#10b981' : '#374151',
                color: '#fff',
                fontSize: '12px',
                fontWeight: 700
              }}
            >
              2
            </span>
            <span style={{ fontSize: '12px', fontWeight: 600, color: step === 2 ? 'var(--text)' : 'var(--text-muted)' }}>
              Profile
            </span>
          </div>

          <div style={{ width: '20px', height: '1px', background: 'var(--border-soft, #2a3040)' }} />

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: step === 3 ? 'var(--accent, #6366f1)' : '#374151',
                color: '#fff',
                fontSize: '12px',
                fontWeight: 700
              }}
            >
              3
            </span>
            <span style={{ fontSize: '12px', fontWeight: 600, color: step === 3 ? 'var(--text)' : 'var(--text-muted)' }}>
              AI Key
            </span>
          </div>
        </div>

        {error ? (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'rgba(239, 68, 68, 0.15)',
              color: '#f87171',
              fontSize: '12px',
              marginBottom: '14px',
              border: '1px solid rgba(239, 68, 68, 0.3)'
            }}
          >
            {error}
          </div>
        ) : null}

        {/* STEP 1: Company */}
        {step === 1 && (
          <form onSubmit={(e) => void handleCompanySubmit(e)}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 6px' }}>🏢 Create Your Company</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted, #94a3b8)', margin: '0 0 16px' }}>
              Set up your workspace organization. All profiles and project cards belong to your company.
            </p>

            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="onboarding-company-name"
                style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}
              >
                Company Name
              </label>
              <input
                id="onboarding-company-name"
                type="text"
                value={companyName}
                autoFocus
                placeholder="e.g. Acme Studio, Freelance Lab"
                onChange={(e) => setCompanyName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border, #333a4d)',
                  background: 'var(--surface-2, #141721)',
                  color: 'var(--text, #f1f5f9)',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button
                type="submit"
                className="btn primary"
                disabled={loading || !companyName.trim()}
                style={{ padding: '8px 16px', fontSize: '13px', fontWeight: 600 }}
              >
                {loading ? 'Creating…' : 'Continue to Profile →'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: Profile */}
        {step === 2 && (
          <form onSubmit={(e) => void handleProfileSubmit(e)}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 6px' }}>👤 Create Your First Profile</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted, #94a3b8)', margin: '0 0 16px' }}>
              Configure your primary identity and Google email account for browser sessions.
            </p>

            <div style={{ marginBottom: '14px' }}>
              <label
                htmlFor="onboarding-profile-name"
                style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}
              >
                Profile Name
              </label>
              <input
                id="onboarding-profile-name"
                type="text"
                value={profileName}
                autoFocus
                placeholder="e.g. Work Profile, Primary"
                onChange={(e) => setProfileName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border, #333a4d)',
                  background: 'var(--surface-2, #141721)',
                  color: 'var(--text, #f1f5f9)',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="onboarding-profile-email"
                style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}
              >
                Google Email
              </label>
              <input
                id="onboarding-profile-email"
                type="email"
                value={profileEmail}
                placeholder="name@gmail.com"
                onChange={(e) => setProfileEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border, #333a4d)',
                  background: 'var(--surface-2, #141721)',
                  color: 'var(--text, #f1f5f9)',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
              <button
                type="button"
                className="btn subtle"
                onClick={() => setStep(1)}
                style={{ padding: '8px 12px', fontSize: '12px' }}
              >
                ← Back
              </button>
              <button
                type="submit"
                className="btn primary"
                disabled={loading || !profileEmail.trim()}
                style={{ padding: '8px 16px', fontSize: '13px', fontWeight: 600 }}
              >
                {loading ? 'Setting up…' : 'Continue to AI Setup →'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Global NVIDIA NIM Key */}
        {step === 3 && (
          <form onSubmit={(e) => void handleAiKeySubmit(e)}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 6px' }}>⚡ Global NVIDIA NIM API Key</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted, #94a3b8)', margin: '0 0 16px' }}>
              Connect your NVIDIA NIM key to power AI chat, summary generation, and autonomous agents across all cards.
            </p>

            <div style={{ marginBottom: '16px' }}>
              <label
                htmlFor="onboarding-ai-key"
                style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}
              >
                API Key
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  id="onboarding-ai-key"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  autoFocus
                  placeholder="nvapi-…"
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => setApiKey(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border, #333a4d)',
                    background: 'var(--surface-2, #141721)',
                    color: 'var(--text, #f1f5f9)',
                    fontSize: '14px',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                <button
                  type="button"
                  className="btn subtle"
                  onClick={() => setShowKey((prev) => !prev)}
                  style={{ padding: '0 12px', fontSize: '12px' }}
                >
                  {showKey ? 'Hide' : 'Show'}
                </button>
              </div>
              <small style={{ display: 'block', marginTop: '6px', fontSize: '11px', color: 'var(--text-muted, #94a3b8)' }}>
                Keys are encrypted in your OS vault. You can edit or delete this key anytime in Global Settings.
              </small>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px' }}>
              <button
                type="button"
                className="btn subtle"
                onClick={() => handleFinish()}
                style={{ padding: '8px 12px', fontSize: '12px', color: 'var(--text-muted)' }}
              >
                Skip for now
              </button>
              <button
                type="submit"
                className="btn primary"
                disabled={loading}
                style={{ padding: '8px 18px', fontSize: '13px', fontWeight: 600 }}
              >
                {loading ? 'Saving…' : apiKey.trim() ? 'Save & Finish' : 'Finish'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
