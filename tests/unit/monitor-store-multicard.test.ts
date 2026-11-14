import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { promises as fs } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { MonitorStore } from '../../src/main/dashboard/monitor-store'

describe('MonitorStore Multi-Card Types', () => {
  let tempDir: string
  let store: MonitorStore

  beforeEach(async () => {
    tempDir = join(tmpdir(), `cosmic-multicard-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await fs.mkdir(tempDir, { recursive: true })
    store = new MonitorStore({ rootDir: tempDir, encryptionAvailable: false })
  })

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true })
  })

  it('creates project cards with 3 distinct card types: freelance, content_creation, knowledge_scraper', async () => {
    // 1. Freelance
    const freelanceCard = await store.upsertProject({
      project: {
        name: 'Client Alpha Redesign',
        cardType: 'freelance',
        clientName: 'Alpha Client',
        profileId: 'prof-1',
        teamId: 'T123',
        appId: 'slack',
        tokenSource: 'oauth',
        monitors: []
      }
    })
    expect(freelanceCard.cardType).toBe('freelance')

    // 2. Content Creation
    const contentCard = await store.upsertProject({
      project: {
        name: 'YouTube & X Strategy',
        cardType: 'content_creation',
        clientName: 'Personal Brand',
        profileId: 'prof-1',
        teamId: 'T_CONTENT',
        appId: 'slack',
        tokenSource: 'manual',
        monitors: [],
        contentCreationConfig: {
          channels: [{ platform: 'youtube', handle: '@techdaily', connected: true }],
          drafts: [
            {
              id: 'draft-1',
              title: 'Agentic AI in 2026',
              content: 'Exploring multi-agent workflows...',
              platform: 'youtube',
              status: 'draft',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          ]
        }
      }
    })
    expect(contentCard.cardType).toBe('content_creation')
    expect(contentCard.contentCreationConfig?.drafts.length).toBe(1)

    // 3. Knowledge Scraper
    const scraperCard = await store.upsertProject({
      project: {
        name: 'Deep Tech Paper Scraper',
        cardType: 'knowledge_scraper',
        clientName: 'Research Lab',
        profileId: 'prof-1',
        teamId: 'T_SCRAPER',
        appId: 'slack',
        tokenSource: 'manual',
        monitors: [],
        knowledgeScraperConfig: {
          crawlTargets: [
            {
              id: 'target-1',
              url: 'https://arxiv.org/list/cs.AI/recent',
              label: 'Arxiv AI',
              crawlIntervalMinutes: 60,
              enabled: true
            }
          ],
          documents: [],
          topicDeltas: []
        }
      }
    })
    expect(scraperCard.cardType).toBe('knowledge_scraper')
    expect(scraperCard.knowledgeScraperConfig?.crawlTargets.length).toBe(1)

    // Verify retrieval
    const projects = await store.listProjects()
    expect(projects.length).toBe(3)
    const types = projects.map((p) => p.cardType)
    expect(types).toContain('freelance')
    expect(types).toContain('content_creation')
    expect(types).toContain('knowledge_scraper')
  })
})
