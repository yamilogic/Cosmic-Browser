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
      // Build minimal defaults per card type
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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-[#161922] border border-[#2A2F3D] rounded-xl w-full max-w-md p-6 shadow-2xl text-slate-100">
        <h3 className="text-lg font-semibold tracking-tight text-white">Create Project Card</h3>
        <p className="text-xs text-slate-400 mt-1">
          Choose a card type. Each card gets its own isolated session partition and data store.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Card Name */}
          <div>
            <label htmlFor="card-name-input" className="block text-xs font-medium text-slate-300 mb-1.5">
              Card Name
            </label>
            <input
              id="card-name-input"
              type="text"
              autoFocus
              required
              placeholder="e.g. Acme Redesign, Tech Insights, AI Paper Scraper"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#0C0D11] border border-[#2A2F3D] text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-1 focus:ring-[#FF5500]"
            />
          </div>

          {/* Card Type Selection (3 Options) */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">Card Type</label>
            <div className="grid grid-cols-1 gap-2.5">
              {/* Freelancing Option */}
              <label
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                  cardType === 'freelance'
                    ? 'border-[#FF5500] bg-[#FF5500]/10 text-white'
                    : 'border-[#2A2F3D] bg-[#0C0D11]/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <input
                  type="radio"
                  name="cardType"
                  value="freelance"
                  checked={cardType === 'freelance'}
                  onChange={() => setCardType('freelance')}
                  className="mt-1 text-[#FF5500] focus:ring-[#FF5500]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium">💼 Freelancing Project</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Client communication (Slack/Teams/WhatsApp), deliverables, contract milestones & auto-replies.
                  </p>
                </div>
              </label>

              {/* Content Creation Option */}
              <label
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                  cardType === 'content_creation'
                    ? 'border-violet-500 bg-violet-500/10 text-white'
                    : 'border-[#2A2F3D] bg-[#0C0D11]/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <input
                  type="radio"
                  name="cardType"
                  value="content_creation"
                  checked={cardType === 'content_creation'}
                  onChange={() => setCardType('content_creation')}
                  className="mt-1 text-violet-500 focus:ring-violet-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium">🎬 Content Creation</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Social channels (YouTube, X, LinkedIn, Substack), script editor, draft pipeline & post scheduler.
                  </p>
                </div>
              </label>

              {/* Auto Knowledge Scraper Option */}
              <label
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                  cardType === 'knowledge_scraper'
                    ? 'border-sky-500 bg-sky-500/10 text-white'
                    : 'border-[#2A2F3D] bg-[#0C0D11]/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <input
                  type="radio"
                  name="cardType"
                  value="knowledge_scraper"
                  checked={cardType === 'knowledge_scraper'}
                  onChange={() => setCardType('knowledge_scraper')}
                  className="mt-1 text-sky-500 focus:ring-sky-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium">🧠 Auto Knowledge Scraper</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Target URL crawlers, extracted document index, vector storage & real-time topic delta monitoring.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#2A2F3D]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !cardName.trim()}
              className="px-5 py-2 rounded-lg text-xs font-medium bg-[#FF5500] hover:bg-[#FF6611] text-white transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Create Card'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
