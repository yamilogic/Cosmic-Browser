import { describe, expect, it, vi } from 'vitest'
import { executeAgentAction } from '../../src/main/dashboard/agent-action-engine'
import {
  buildAiAnsSystemPrompt,
  generateAiAnswer,
  looksLikeNonAnswer
} from '../../src/main/dashboard/ai-ans'
import { AI_PERSONAS } from '../../src/main/dashboard/ai-personas'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

/**
 * /ai-ans must ANSWER the request using the model's knowledge and post that answer. Reported:
 *   "/ai-ans [professional] : send the 10 place name" -> posted "Could you please clarify which list of
 *   place names you require?"; "send the 10 anime name" -> posted "I am unable to provide a list of
 *   anime titles, as that falls outside the scope of my professional responsibilities."
 * The persona only controls TONE; it never decides which topics are allowed, and the model never asks back.
 */
describe('looksLikeNonAnswer', () => {
  it.each([
    'Could you please clarify which list of place names you require?',
    'I am unable to provide a list of anime titles, as that falls outside the scope of my professional responsibilities. Please let me know if there is a business-related matter I can assist you with.',
    "I'm unable to help with that.",
    'I cannot provide that information.',
    'Which place names do you want?',
    'Please specify what kind of places you mean.',
    'As an AI language model, I do not have opinions.'
  ])('flags %j', (text) => expect(looksLikeNonAnswer(text)).toBe(true))

  it.each([
    '1. Tokyo\n2. Paris\n3. Cairo',
    'Here are 10 anime: Naruto, Bleach, One Piece, Death Note, Attack on Titan, Fullmetal Alchemist, Demon Slayer, Hunter x Hunter, Steins;Gate, Cowboy Bebop.',
    'The deadline is Friday. Can we confirm the scope by Wednesday?', // a real answer that happens to contain a question
    '- Tokyo\n- Rome\n- Lima?'
  ])('accepts %j', (text) => expect(looksLikeNonAnswer(text)).toBe(false))
})

describe('buildAiAnsSystemPrompt', () => {
  const prompt = buildAiAnsSystemPrompt({
    persona: AI_PERSONAS.professional,
    channelName: 'all-agentwork',
    history: [{ user: 'Utkarsh', text: 'no i will not' }]
  })

  it('keeps the persona tone and the channel context', () => {
    expect(prompt).toContain(AI_PERSONAS.professional.instruction)
    expect(prompt).toContain('#all-agentwork')
    expect(prompt).toContain('Utkarsh: no i will not')
  })

  it('orders the model to answer directly: no clarifying questions, no refusals, any topic', () => {
    const p = prompt.toLowerCase()
    expect(p).toContain('never ask')
    expect(p).toContain('never refuse')
    expect(p).toContain('any topic')
    expect(p).toContain('tone')
    expect(p).toContain('only the message')
  })
})

describe('generateAiAnswer', () => {
  it('returns a good answer on the first try (one model call)', async () => {
    const llm = vi.fn().mockResolvedValue('1. Tokyo\n2. Paris')
    expect(await generateAiAnswer(llm, 'send 2 places', 'SYS')).toBe('1. Tokyo\n2. Paris')
    expect(llm).toHaveBeenCalledTimes(1)
  })

  it('a clarifying question / refusal triggers ONE stronger retry, and the retry is posted', async () => {
    const llm = vi
      .fn()
      .mockResolvedValueOnce('Could you please clarify which list of place names you require?')
      .mockResolvedValueOnce('1. Tokyo\n2. Paris\n3. Cairo')
    expect(await generateAiAnswer(llm, 'send the 10 place name', 'SYS')).toBe('1. Tokyo\n2. Paris\n3. Cairo')
    expect(llm).toHaveBeenCalledTimes(2)
    expect(llm.mock.calls[1][1]).toContain('SYS')
    expect(String(llm.mock.calls[1][1]).toLowerCase()).toContain('answer')
  })

  it('never loops: two bad answers -> the retry result is returned after exactly two calls', async () => {
    const llm = vi.fn().mockResolvedValue('I am unable to help with that.')
    await generateAiAnswer(llm, 'x', 'SYS')
    expect(llm).toHaveBeenCalledTimes(2)
  })

  it('an empty answer is an error (the engine falls back to its template)', async () => {
    const llm = vi.fn().mockResolvedValue('   ')
    await expect(generateAiAnswer(llm, 'x', 'SYS')).rejects.toThrow('Empty LLM response')
  })
})

describe('executeAgentAction /ai-ans end to end (engine)', () => {
  const project = {
    id: 'p1', name: 'AgentWork', clientName: 'AW', profileId: 'pf1', teamId: 'T1', appId: 'slack', tokenSource: 'oauth', monitors: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    sources: [{ id: 's1', kind: 'browser', platform: 'slack', workspaceId: 'T1', workspaceName: 'AW', role: 'client', enabled: true, backfillDays: 1,
      channels: [{ id: 'C0C78ULV7RT', name: 'all-agentwork', enabled: true, agentRead: true, agentWrite: true }] }]
  } as unknown as DashboardProject

  it('posts the ANSWER, not the clarifying question the model first produced', async () => {
    const sendMessage = vi.fn().mockResolvedValue({ ok: true, message: { ts: '1.0' } })
    const llm = vi
      .fn()
      .mockResolvedValueOnce('Could you please clarify which list of place names you require?')
      .mockResolvedValueOnce('1. Tokyo\n2. Paris\n3. Cairo')
    const res = await executeAgentAction(
      { type: 'generate_ai_reply', channelNameOrId: 'all-agentwork', persona: 'professional', text: 'send the 10 place name' },
      { projectId: 'p1', project, chatService: { loadMessages: vi.fn().mockResolvedValue({ messages: [] }), sendMessage } as never, llmGenerate: llm }
    )
    expect(res.ok).toBe(true)
    expect(sendMessage).toHaveBeenCalledWith(expect.objectContaining({ text: '1. Tokyo\n2. Paris\n3. Cairo' }))
  })

  it('the system prompt it sends orders a direct answer', async () => {
    const llm = vi.fn().mockResolvedValue('Naruto, Bleach, One Piece')
    await executeAgentAction(
      { type: 'generate_ai_reply', channelNameOrId: 'all-agentwork', persona: 'professional', text: 'send the 10 anime name' },
      { projectId: 'p1', project, chatService: { loadMessages: vi.fn().mockResolvedValue({ messages: [] }), sendMessage: vi.fn().mockResolvedValue({ ok: true, message: { ts: '1' } }) } as never, llmGenerate: llm }
    )
    expect(String(llm.mock.calls[0][1]).toLowerCase()).toContain('never refuse')
  })
})
