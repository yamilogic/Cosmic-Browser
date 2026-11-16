import type { DashboardProject } from '../../shared/dashboard-contract'
import type { AgentAction } from './agent-action-engine'
import { channelScore, cleanChannel, normalizePlatformName } from './agent-channel-resolver'

export function detectAgentAction(
  prompt: string,
  project?: DashboardProject,
  activeChannelId?: string
): AgentAction | null {
  const p = prompt.trim()
  if (!p) return null

  // 1. Explicit JSON action block emitted by LLM: ```action { ... } ``` or raw JSON {"action": ...}
  const actionMatch = p.match(/```action\s*([\s\S]*?)\s*```/i) || p.match(/\{[\s\r\n]*"action"\s*:\s*"([^"]+)"[\s\S]*?\}/i)
  if (actionMatch) {
    try {
      const rawJson = actionMatch[0].startsWith('```') ? actionMatch[1] : actionMatch[0]
      const parsed = JSON.parse(rawJson)
      if (parsed && typeof parsed.action === 'string') {
        const rawAction = parsed.action.toLowerCase()
        const actionType: AgentAction['type'] =
          rawAction === 'send_slack' ||
          rawAction === 'send_message' ||
          rawAction === 'send_whatsapp' ||
          rawAction === 'send_teams' ||
          rawAction === 'send_chat'
            ? 'send_slack'
            : rawAction === 'read_channel' ||
              rawAction === 'read_messages' ||
              rawAction === 'read_chat'
              ? 'read_channel'
              : (parsed.action as AgentAction['type'])
        const channels = Array.isArray(parsed.channels)
          ? parsed.channels
          : parsed.channel
            ? [parsed.channel]
            : undefined
        return {
          type: actionType,
          channelNameOrId: parsed.channel || parsed.channelNameOrId,
          targetChannels: channels,
          text: parsed.text,
          count: Number(parsed.count) || undefined,
          intervalMinutes: Number(parsed.intervalMinutes) || undefined,
          enabled: parsed.enabled !== false
        }
      }
    } catch {
      // ignore JSON parse error and proceed to intent matching
    }
  }

  // 1B. Help & Cheatsheet commands: /help, /help-slack, /help-whatsapp, /help-teams, help, ?
  if (/^\/(?:help-slack|help_slack)\b/i.test(p) || /^help-slack\b/i.test(p)) {
    return { type: 'show_help', platform: 'slack' }
  }
  if (/^\/(?:help-whatsapp|help_whatsapp)\b/i.test(p) || /^help-whatsapp\b/i.test(p)) {
    return { type: 'show_help', platform: 'whatsapp' }
  }
  if (/^\/(?:help-teams|help_teams)\b/i.test(p) || /^help-teams\b/i.test(p)) {
    return { type: 'show_help', platform: 'teams' }
  }
  if (/^\/help\b/i.test(p) || p.toLowerCase() === 'help' || p === '?') {
    return { type: 'show_help', platform: 'all' }
  }

  // 1C & 1D. Order-Independent Colon Dispatch & AI Answer:
  // Examples:
  // @AgentWork #agentworkprojecttesting /send : hii bro how are you ??
  // @AgentWork #agentworkprojecttesting /ai-ans [professional] : gave their 10 anime name
  // /send @slack #Ashutosh : hello bro
  // #agentworkprojecttesting /send : exact text here
  // /send : hello world
  // /ai-ans [friendly] : ask status
  const colonIdx = p.indexOf(':')
  if (colonIdx > 0) {
    const header = p.slice(0, colonIdx).trim()
    const payload = p.slice(colonIdx + 1).trim()

    const isAiAns = /(?:^|\s|\b)(?:\/ai-ans|\/ai-answer|ai-ans)\b/i.test(header)
    const isAskOnly = /(?:^|\s)(?:\/ask|\/chat-only|\/chat_only)\b/i.test(header) // slash only: "I want to ask: x" is plain text
    const isSend =
      (/(?:^|\s|\b)(?:\/send|send|post)\b/i.test(header) || /[@#]/.test(header)) &&
      !isAskOnly &&
      !isAiAns

    if (isAiAns || isAskOnly || isSend) {
      const atMatch = header.match(/@([a-zA-Z0-9_-]+)/)
      const hashMatch =
        header.match(/#([a-zA-Z0-9_\s-]+?)(?=\s+(?:\/(?:send|ai-ans|ai-answer|ask|chat-only|chat_only|post)|\/|:|$))/i) ||
        header.match(/#([a-zA-Z0-9_-]+)/)
      const personaMatch = header.match(/\[([a-zA-Z0-9_-]+)\]/)

      let rawPlatform = atMatch ? atMatch[1].trim() : undefined
      let rawTarget = hashMatch ? hashMatch[1].trim() : undefined

      // If no hashMatch, check if target was specified with "to/in <target>" in header
      if (!rawTarget) {
        const targetInHeader = header.match(/(?:to|in|for|into)\s+(?:the\s+)?(?:#|@)?([a-zA-Z0-9_-]+)/i)
        if (targetInHeader && !normalizePlatformName(targetInHeader[1])) {
          rawTarget = targetInHeader[1].trim()
        }
      }

      // If atMatch is present but no hashMatch, check if atMatch was a target channel/person instead of platform
      if (!rawTarget && atMatch) {
        const candidate = atMatch[1].trim()
        const detectedPlat = normalizePlatformName(candidate)
        if (detectedPlat) {
          rawPlatform = detectedPlat
        } else {
          let isChannel = false
          if (project?.sources) {
            for (const s of project.sources) {
              if (s.channels?.some((c) => c.name.replace(/^[#@]/, '').toLowerCase() === candidate.toLowerCase())) {
                isChannel = true
                break
              }
            }
          }
          if (isChannel) {
            rawTarget = candidate
            rawPlatform = undefined
          }
        }
      }

      const detectedFromTarget = normalizePlatformName(rawTarget)
      if (detectedFromTarget) {
        rawPlatform = detectedFromTarget
        rawTarget = undefined
      }

      const target = rawTarget || activeChannelId || undefined
      const persona = personaMatch ? personaMatch[1].toLowerCase().trim() : 'professional'

      if (isAskOnly) {
        return {
          type: 'chat_only_query',
          platform: rawPlatform,
          channelNameOrId: target,
          targetChannels: target ? [target] : undefined,
          text: payload || 'Please summarize the latest conversation.'
        }
      }

      if (isAiAns) {
        return {
          type: 'generate_ai_reply',
          platform: rawPlatform,
          channelNameOrId: target,
          targetChannels: target ? [target] : undefined,
          persona,
          text: payload || 'Please answer the last message professionally.'
        }
      }

      if (isSend && payload) {
        return {
          type: 'send_slack',
          platform: rawPlatform,
          channelNameOrId: target,
          targetChannels: target ? [target] : undefined,
          text: payload
        }
      }
    }
  }

  // 1E. Fallback /ai-ans command without colon:
  // Examples:
  // /ai-ans @slack #Ashutosh [friendly] ask how the project is going
  // /ai-ans [professional] give an answer
  const aiAnsMatch = p.match(
    /^(?:\/ai-ans|\/ai-answer|ai-ans)\s*(?:@([a-zA-Z0-9_-]+)\s+)?(?:#([a-zA-Z0-9_-]+)\s*)?(?:\[([a-zA-Z0-9_-]+)\]\s*)?(?::\s*|\s+)?([\s\S]+)$/i
  )
  if (aiAnsMatch) {
    const rawPlatform = normalizePlatformName(aiAnsMatch[1]?.trim()) || aiAnsMatch[1]?.trim()
    const rawTarget = aiAnsMatch[2]?.trim() || activeChannelId
    const persona = aiAnsMatch[3]?.toLowerCase().trim() || 'professional'
    const instruction = aiAnsMatch[4]?.trim() || 'Please answer the last message professionally.'
    return {
      type: 'generate_ai_reply',
      platform: rawPlatform,
      channelNameOrId: rawTarget,
      targetChannels: rawTarget ? [rawTarget] : undefined,
      persona,
      text: instruction
    }
  }

  // 1F. Private Chat Query (/ask or /chat-only) without colon:
  // Examples:
  // /ask what was discussed today?
  // /chat-only summarize recent deliverables
  // /ask @slack #agentwork tell me 10 anime names
  const askMatch = p.match(
    /^(?:\/ask|\/chat-only|\/chat_only)\s*(?:@([a-zA-Z0-9_-]+)\s+)?(?:#([a-zA-Z0-9_-]+)\s*)?(?::\s*|\s+)?([\s\S]*)$/i
  )
  if (askMatch) {
    const rawPlatform = normalizePlatformName(askMatch[1]?.trim()) || askMatch[1]?.trim()
    const rawTarget = askMatch[2]?.trim() || activeChannelId
    const query = askMatch[3]?.trim() || 'Please summarize the latest updates.'
    return {
      type: 'chat_only_query',
      platform: rawPlatform,
      channelNameOrId: rawTarget,
      targetChannels: rawTarget ? [rawTarget] : undefined,
      text: query
    }
  }

  // 2. Capabilities check
  // E.g.: "hiii here tell is you can send the messsage in the slack ?",
  //       "is you have capability to schedule any task ??",
  //       "what can you do", "can you send messages", "what are your tools"
  const isCapabilitiesQuery =
    /\b(?:what\s+can\s+you\s+do|what\s+are\s+your\s+tools|capabilities|what\s+channels)\b/i.test(p) ||
    (/\b(?:is\s+you\s+(?:can|have)|can\s+you|can\s+i|are\s+you\s+able|tell\s+.*?\byou\s+can|capability\s+to)\b/i.test(p) &&
      /\b(?:send|post|mess?ag?e?s?|schedule)\b/i.test(p) &&
      !/(?:in|to)\s+(?:the\s+)?(?:#)?[a-zA-Z0-9_-]+(?:\s+channel)?\s+(?:hi|hello|hlw|saying|with|text)/i.test(p) &&
      !/(?:send|post)\s+(?:hi|hello|hlw|["'].*?["'])\s+(?:in|to)/i.test(p))

  if (isCapabilitiesQuery) {
    return { type: 'list_capabilities' }
  }

  // 3. Trigger Scrape / Sync
  // Examples: "scrape now", "trigger the scraping", "trigger scrape", "start scrape", "sync now"
  if (/\b(scrape\s+now|trigger\s+(?:the\s+)?scraping|trigger\s+scrape|run\s+scrape|start\s+scrape|sync\s+now)\b/i.test(p)) {
    return { type: 'trigger_scrape' }
  }

  // 4. Intent: Schedule Scrape
  // Examples: "schedule scraping every 15m", "schedule scrape every 20s", "schedule task every 15m"
  const schedMatch = p.match(/\b(?:schedule|interval)\b.*?\b(\d+(?:\.\d+)?)\s*(s|sec|seconds|m|min|minutes|h|hours)\b/i)
  if (schedMatch) {
    const num = Number(schedMatch[1])
    const unit = schedMatch[2].toLowerCase()
    let mins = num
    if (unit.startsWith('s')) mins = num / 60
    if (unit.startsWith('h')) mins = num * 60
    return { type: 'set_schedule', intervalMinutes: mins, enabled: true }
  }

  // 5. Intent: Send Slack Message (Supports single and multiple recipients)
  if (/\b(?:send|post|write)\b/i.test(p)) {
    const targetSet = new Set<string>()

    // 5A. Extract message text
    let messageText = ''
    const quoteMatch = p.match(/["'“]([^"'“”]+)["'”]/)
    if (quoteMatch) {
      messageText = quoteMatch[1].trim()
    } else {
      const trailingMatch = p.match(
        /(?:(?:and\s+)?(?:then|ten)\s+send\s+(?:the\s+|that\s+|him\s+|her\s+)?message\s*(?:thier|there)?\s*[:,-]?\s*)(.+)$/i
      )
      if (trailingMatch) {
        messageText = trailingMatch[1].trim()
      } else {
        const textMatch = p.match(
          /(?:send\s+(?:the\s+|that\s+|him\s+|her\s+)?message\s*(?:thier|there)?\s*[:,-]?\s*|\s+(?:message|text)\s*[:,-]\s*|\s+saying\s+)(.+)$/i
        )
        if (textMatch) {
          messageText = textMatch[1].trim()
        }
        if (!messageText && p.includes(':')) {
          const colonText = p.slice(p.indexOf(':') + 1).trim()
          if (colonText) messageText = colonText
        }
      }
      if (messageText) {
        const preambleMatch = messageText.match(
          /^(?:(?:to|in|for|into)\s+(?:the\s+)?(?:#|@)?([a-zA-Z0-9_\s-]+?)\s*(?:channel)?\s*(?:properly\s*)?(?:like|saying|that|:|-|,)\s*)/i
        )
        if (preambleMatch) {
          const candidateTarget = preambleMatch[1]?.trim()
          if (candidateTarget && targetSet.size === 0) {
            targetSet.add(candidateTarget)
          }
          messageText = messageText.slice(preambleMatch[0].length).trim()
        }
        messageText = messageText.replace(/^(?:(?:properly\s+)?(?:like|saying|that|as)\s*[:,-]?\s*)/i, '').trim()
        messageText = messageText
          .replace(/\s*(?:as\s+(?:y+ou|u)\s+want)?\s*(?:in\s+(?:thier|there))?$/i, '')
          .replace(/\s*(?:properly)?\s*(?:in\s+(?:thier|there))?$/i, '')
          .trim()
      }
    }

    // 5B. Extract target channels / people
    if (project) {
      const allChannels = (project.sources ?? []).flatMap((s) => s.channels ?? [])
      const pLower = p.toLowerCase()
      for (const ch of allChannels) {
        const cleanName = cleanChannel(ch.name)
        const firstName = cleanName.split(/\s+/)[0]
        if (
          pLower.includes(cleanName) ||
          (firstName.length > 2 && new RegExp(`\\b${firstName}\\b`, 'i').test(pLower)) ||
          channelScore(pLower, ch.name) >= 0.75
        ) {
          targetSet.add(ch.name)
        }
      }
    }

    if (targetSet.size === 0) {
      const targetMatch =
        p.match(/(?:send|post|write)\s+(?:the\s+)?(?:message\s+)?(?:in|to|into)\s+(?:the\s+)?(?:slack\s*[-:]?\s*)?([a-zA-Z0-9_#@,\s-]+?)(?:\s*-\s*send|\s+channel|\s*[:,-]\s*["']|\s+text|\s+message|\s+saying|\s*$)/i) ||
        p.match(/([a-zA-Z0-9_#@,\s-]+?)\s+(?:send|post|write)\s+(?:both|all|simple|him|her|\s*["'])/i)

      if (targetMatch) {
        const rawTargetStr = targetMatch[1].trim()
        const parts = rawTargetStr.split(/\s*(?:and|&|,)\s*/i).filter((s) => s.trim().length > 0)
        for (const part of parts) {
          const cleaned = part.replace(/^[#@]+/, '').trim()
          if (cleaned && !['slack', 'the', 'message', 'simple'].includes(cleaned.toLowerCase())) {
            targetSet.add(cleaned)
          }
        }
      }
    }

    const detectedTargets = Array.from(targetSet)

    if (detectedTargets.length > 0) {
      return {
        type: 'send_slack',
        channelNameOrId: detectedTargets[0],
        targetChannels: detectedTargets,
        text: messageText || 'Hello'
      }
    } else if (activeChannelId) {
      return {
        type: 'send_slack',
        channelNameOrId: activeChannelId,
        targetChannels: [activeChannelId],
        text: messageText || 'Hello'
      }
    }
  }

  // 6. Intent: Read Channel Messages
  const readPatterns = [
    /(?:what\s+are\s+)?(?:the\s+)?(?:last|latest)?\s*(\d+)?\s*(?:message|messages)\s+(?:in|from|of)\s+(?:the\s+)?(?:#)?([a-zA-Z0-9_-]+)/i,
    /(?:read|tell|show|get)\s+(?:me\s+)?(?:what\s+are\s+)?(?:the\s+)?(?:last|latest)?\s*(\d+)?\s*(?:message|messages)\s+(?:in|from|of)\s+(?:the\s+)?(?:#)?([a-zA-Z0-9_-]+)/i,
    /(?:read|tell|show|get)\s+(?:me\s+)?(?:the\s+)?(?:last|latest)\s*(\d+)?\s*(?:message|messages)/i
  ]
  for (let i = 0; i < readPatterns.length; i++) {
    const m = p.match(readPatterns[i])
    if (m) {
      const count = m[1] ? Number(m[1]) : 3
      const channel = m[2] ? m[2].trim() : activeChannelId
      if (channel) {
        return { type: 'read_channel', channelNameOrId: channel, count }
      }
    }
  }

  return null
}
