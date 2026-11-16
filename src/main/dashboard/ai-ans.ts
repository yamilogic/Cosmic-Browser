import type { AIPersonaDef, PersonaMessageItem } from './ai-personas'

/**
 * /ai-ans = "write the answer to this request and post it". The model must answer from its own
 * knowledge. The persona controls TONE and format only; it never limits which topics are allowed, and
 * the model never asks the user a question back (nobody is there to reply to it).
 */
const ANSWER_DIRECTLY_RULES = [
  'You are writing a message that will be posted in a team chat on behalf of the user.',
  'Fulfil the request directly, using your own knowledge (lists, facts, ideas, drafts and explanations about any topic are all fine).',
  'Never ask a clarifying question: if the request is ambiguous, choose the most sensible interpretation and answer it.',
  'Never refuse and never say a topic is outside your scope or role; the persona below sets only the TONE, not the allowed topics.',
  'Use the recent messages only as context when they are relevant to the request.',
  'Output only the message to post: no preface such as "Sure" or "Here is", no notes about your instructions. Plain text, short lines or a numbered list, no markdown headings.'
].join('\n')

const RETRY_RULE =
  'IMPORTANT: your previous reply asked a question or refused. Answer the request now, directly, with concrete content. Do not ask anything. Do not refuse. Output only the message to post.'

export function buildAiAnsSystemPrompt(options: {
  persona: AIPersonaDef
  channelName: string
  history?: PersonaMessageItem[]
}): string {
  const recent = (options.history ?? []).slice(-10).map((m) => `${m.user ?? 'Someone'}: ${m.text ?? ''}`)
  return [
    ANSWER_DIRECTLY_RULES,
    `[TONE: ${options.persona.label.toUpperCase()}]\n${options.persona.instruction}`,
    `Channel or contact: #${options.channelName}`,
    recent.length > 0 ? `Recent messages (context only):\n${recent.join('\n')}` : ''
  ]
    .filter(Boolean)
    .join('\n\n')
}

const NON_ANSWER_PATTERNS: RegExp[] = [
  /^\s*(could|can|would|will) you (please )?(clarify|specify|tell me|provide more|let me know)/i,
  /\b(please )?(clarify|specify) (which|what|who|how|whether)\b/i,
  /\b(i am|i'm) (unable|not able) to\b/i,
  /^\s*i (cannot|can't|won't|am not able)\b/i,
  /\b(outside|beyond) (of )?(the )?scope of my\b/i,
  /^\s*as an ai\b/i,
  /^\s*(which|what kind of|what type of|who|how many) [^\n]{0,80}\b(do you|would you|did you)\b[^\n]*\?\s*$/i
]

/** A reply that is a clarifying question or a refusal instead of an answer. */
export function looksLikeNonAnswer(text: string): boolean {
  const t = text.trim()
  if (NON_ANSWER_PATTERNS.some((re) => re.test(t))) return true
  // a short single-line reply that is nothing but a question
  return t.length < 160 && !t.includes('\n') && /\?\s*$/.test(t) && /^(could|can|would|which|what|who|do|did|is|are)\b/i.test(t)
}

/**
 * Generates the answer; if the model replies with a question or a refusal, retries ONCE with a
 * stronger instruction (never loops). An empty answer is an error so the engine can fall back.
 */
export async function generateAiAnswer(
  llm: (prompt: string, systemPrompt?: string) => Promise<string>,
  instruction: string,
  systemPrompt: string
): Promise<string> {
  let text = (await llm(instruction, systemPrompt)).trim()
  if (!text || looksLikeNonAnswer(text)) {
    const retry = (await llm(instruction, `${systemPrompt}\n\n${RETRY_RULE}`)).trim()
    if (retry) text = retry
  }
  if (!text) throw new Error('Empty LLM response')
  return text
}
