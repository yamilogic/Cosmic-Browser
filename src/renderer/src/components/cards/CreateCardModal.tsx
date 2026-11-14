import React, { useState } from 'react'
import type { ProjectCardType } from '../../../../shared/dashboard-contract'

interface CreateCardModalProps {
  isOpen: boolean
  profileId: string
  onClose: () => void
  onCardCreated?: () => void
}

export const CreateCardModal: React.FC<CreateCardModalProps> = ({
  isOpen,
  profileId,
  onClose,
  onCardCreated
}) => {
  const [cardName, setCardName] = useState('')
  const [cardType, setCardType] = useState<ProjectCardType>('freelance')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const name = cardName.trim()
    if (!name) return

    setIsSubmitting(true)
    setError(null)

    try {
      const projectPayload: any = {
        name,
        cardType,
        clientName: name,
        profileId,
        teamId: `workspace_${Date.now()}`,
        appId: 'slack',
        tokenSource: 'manual',
        monitors: []
      }

      if (cardType === 'content_creation') {
        projectPayload.contentCreationConfig = {
          channels: [],
          drafts: []
        }
      } else if (cardType === 'knowledge_scraper') {
        projectPayload.knowledgeScraperConfig = {
          crawlTargets: [],
          documents: [],
          topicDeltas: []
        }
      }

      await window.api.dashboard.upsertProject({ project: projectPayload })
      setCardName('')
      setCardType('freelance')
      onCardCreated?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create card')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="cosmic-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="create-card-title">
      <div className="cosmic-modal-card">
        <h3 id="create-card-title" style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px' }}>
          Create Project Card
        </h3>
        <p style={{ fontSize: '12px', color: '#8C94A6', marginBottom: '20px' }}>
          Choose a card type. Each card receives its own isolated session partition and data store.
        </p>

        <form onSubmit={handleSubmit}>
          {/* Card Name */}
          <div style={{ marginBottom: '16px' }}>
            <label
              htmlFor="card-name-input"
              style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#A0A8BA', marginBottom: '6px' }}
            >
              CARD NAME
            </label>
            <input
              id="card-name-input"
              type="text"
              autoFocus
              required
              placeholder="e.g. Acme Redesign, Tech Insights, AI Scraper"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              className="cosmic-input"
            />
          </div>

          {/* Card Type Selection (3 Options) */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#A0A8BA', marginBottom: '8px' }}>
              CARD TYPE (ISOLATED WORKFLOW)
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {/* Freelancing Option */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: cardType === 'freelance' ? '1px solid #FF5500' : '1px solid #2B3040',
                  background: cardType === 'freelance' ? 'rgba(255, 85, 0, 0.12)' : '#0E1017',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="radio"
                  name="cardType"
                  value="freelance"
                  checked={cardType === 'freelance'}
                  onChange={() => setCardType('freelance')}
                  style={{ marginTop: '3px' }}
                />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#FFFFFF' }}>💼 Freelancing Project</div>
                  <div style={{ fontSize: '11px', color: '#8C94A6', marginTop: '2px' }}>
                    Client communication (Slack/Teams/WhatsApp), deliverables, contract milestones & auto-replies.
                  </div>
                </div>
              </label>

              {/* Content Creation Option */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: cardType === 'content_creation' ? '1px solid #8B5CF6' : '1px solid #2B3040',
                  background: cardType === 'content_creation' ? 'rgba(139, 92, 246, 0.12)' : '#0E1017',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="radio"
                  name="cardType"
                  value="content_creation"
                  checked={cardType === 'content_creation'}
                  onChange={() => setCardType('content_creation')}
                  style={{ marginTop: '3px' }}
                />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#FFFFFF' }}>🎬 Content Creation</div>
                  <div style={{ fontSize: '11px', color: '#8C94A6', marginTop: '2px' }}>
                    Social channels (YouTube, X, LinkedIn), draft pipeline & post scheduler.
                  </div>
                </div>
              </label>

              {/* Auto Knowledge Scraper Option */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: cardType === 'knowledge_scraper' ? '1px solid #10B981' : '1px solid #2B3040',
                  background: cardType === 'knowledge_scraper' ? 'rgba(16, 185, 129, 0.12)' : '#0E1017',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="radio"
                  name="cardType"
                  value="knowledge_scraper"
                  checked={cardType === 'knowledge_scraper'}
                  onChange={() => setCardType('knowledge_scraper')}
                  style={{ marginTop: '3px' }}
                />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#FFFFFF' }}>🔍 Auto Knowledge Scraper</div>
                  <div style={{ fontSize: '11px', color: '#8C94A6', marginTop: '2px' }}>
                    Passive C++ Chromium network sniffer, auth token vault, DOM crawling & topic delta ledger.
                  </div>
                </div>
              </label>
            </div>
          </div>

          {error && (
            <div style={{ color: '#EF4444', fontSize: '12px', marginBottom: '14px' }}>
              {error}
            </div>
          )}

          {/* Form Action Buttons */}
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onClose}
              className="cosmic-btn-secondary"
              style={{ width: 'auto', padding: '8px 16px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !cardName.trim()}
              className="cosmic-btn-primary"
              style={{ width: 'auto', padding: '8px 20px', opacity: isSubmitting || !cardName.trim() ? 0.6 : 1 }}
            >
              {isSubmitting ? 'Creating Card...' : 'Create Card'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
