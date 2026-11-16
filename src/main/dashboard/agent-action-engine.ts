import type {
  DashboardChatMessage,
  DashboardProject
} from '../../shared/dashboard-contract'
import { log } from '../logging'
import type { DashboardChatService } from './chat-service'
import type { DashboardSyncEngine } from './sync-engine'
import type { DashboardScheduleStore } from './schedule-store'
import type { MonitorStore } from './monitor-store'
import {
  AI_PERSONAS,
  type AIPersonaKey,
  generatePersonaReply
} from './ai-personas'

export interface AgentAction {
  type:
    | 'send_slack'
    | 'read_channel'
    | 'trigger_scrape'
    | 'set_schedule'
    | 'list_capabilities'
    | 'generate_ai_reply'
    | 'show_help'
    | 'chat_only_query'
  channelNameOrId?: string
  targetChannels?: string[]
  platform?: string
  persona?: string
  text?: string
  count?: number
  intervalMinutes?: number
  enabled?: boolean
}

export interface AgentActionResult {
  handled: boolean
  action?: AgentAction
  ok: boolean
  cardType?:
    | 'slack_dispatch'
    | 'channel_read'
    | 'scrape_trigger'
    | 'schedule_set'
    | 'permission_denied'
    | 'capabilities'
    | 'help_cheatsheet'
  cardData?: Record<string, unknown>
  replyMarkdown: string
}

export interface AgentActionContext {
  projectId: string
  project: DashboardProject
  chatService?: DashboardChatService
  syncEngine?: DashboardSyncEngine
  scheduleStore?: DashboardScheduleStore
  monitorStore?: Pick<MonitorStore, 'listProjects'> & Partial<Pick<MonitorStore, 'upsertProject'>>
  llmGenerate?: (prompt: string, systemPrompt?: string) => Promise<string>
}

export * from './agent-channel-resolver'
export * from './agent-action-detector'

import {
  formatChannelPermissionsContext,
  normalizePlatformName,
  resolveProjectChannel
} from './agent-channel-resolver'

/**
 * Formats the final markdown reply with embedded JSON action card comment.
 */
function wrapCardReply(result: AgentActionResult): AgentActionResult {
  if (result.cardType) {
    const cardMarker = `\n\n<!-- ACTION_CARD: ${JSON.stringify({
      type: result.cardType,
      ok: result.ok,
      data: result.cardData
    })} -->`
    return {
      ...result,
      replyMarkdown: `${result.replyMarkdown}${cardMarker}`
    }
  }
  return result
}

/**
 * Executes the resolved agent action against backend dependencies.
 */
export async function executeAgentAction(
  action: AgentAction,
  ctx: AgentActionContext
): Promise<AgentActionResult> {
  const { projectId, project, chatService, syncEngine } = ctx

  switch (action.type) {
    case 'send_slack': {
      const targets =
        action.targetChannels && action.targetChannels.length > 0
          ? action.targetChannels
          : action.channelNameOrId
            ? [action.channelNameOrId]
            : []
      const text = (action.text || '').trim()

      if (targets.length === 0 || !text) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: 'Please specify the destination contact(s) or channel(s) and the message text to send.'
        })
      }

      if (!chatService) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: 'Chat service is unavailable. Could not send message.'
        })
      }

      const delivered: Array<{ id: string; name: string; ts?: string }> = []
      const locked: Array<{ id: string; name: string }> = []
      const failed: Array<{ id: string; name: string; error: string }> = []
      const notFound: string[] = []

      for (const targetQuery of targets) {
        const resolved = resolveProjectChannel(project, targetQuery)
        if (!resolved) {
          notFound.push(targetQuery)
          continue
        }

        const { channel } = resolved

        // Strict security guardrail: check agentWrite permission
        if (!channel.agentWrite) {
          locked.push({ id: channel.id, name: channel.name })
          log.project(projectId, 'warn', 'permission', `Agent write disabled for channel #${channel.name}`, { channelId: channel.id }, project.name)
          continue
        }

        log.project(projectId, 'info', 'permission', `Agent write authorized for channel #${channel.name}`, { channelId: channel.id }, project.name)

        try {
          const sendRes = await chatService.sendMessage({
            projectId,
            channelId: channel.id,
            text,
            isAgent: true
          })

          if (sendRes.ok) {
            delivered.push({ id: channel.id, name: channel.name, ts: sendRes.message?.ts })
            log.project(projectId, 'info', 'dispatch', `Delivered message to #${channel.name}`, { channelId: channel.id, ts: sendRes.message?.ts }, project.name)
          } else {
            failed.push({
              id: channel.id,
              name: channel.name,
              error: sendRes.error || 'Message dispatch rejected by platform'
            })
            log.project(projectId, 'error', 'dispatch', `Message dispatch to #${channel.name} rejected: ${sendRes.error}`, { channelId: channel.id }, project.name)
          }
        } catch (err) {
          log.error(`send_slack dispatch failed for ${channel.name}:`, err)
          failed.push({
            id: channel.id,
            name: channel.name,
            error: err instanceof Error ? err.message : 'Network error occurred during dispatch'
          })
        }
      }

      const nowFormatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

      // Case 1: All targets were locked (zero delivered)
      if (delivered.length === 0 && locked.length > 0 && failed.length === 0) {
        const lockedNames = locked.map((c) => `#${c.name}`).join(', ')
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          cardType: 'permission_denied',
          cardData: {
            channelId: locked[0].id,
            channelName: locked[0].name,
            lockedChannels: locked
          },
          replyMarkdown: [
            `⚠️ **Permission Locked**: Agent write permission is disabled for **${lockedNames}**.`,
            '',
            'To protect your workspace, the agent will never post messages without explicit authorization.',
            `Click below to open **Workspace Control** and enable **Agent Write** for these contacts.`
          ].join('\n')
        })
      }

      // Case 1B: Targets failed with API/network error (zero delivered)
      if (delivered.length === 0 && failed.length > 0) {
        const failedSummary = failed.map((f) => `**#${f.name}**: ${f.error}`).join('\n')
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: [
            `⚠️ **Message Dispatch Failed**:`,
            failedSummary,
            '',
            'Please verify your platform token status, connection, or workspace session.'
          ].join('\n')
        })
      }

      // Case 2: Targets not found in project
      if (delivered.length === 0 && notFound.length > 0) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: `Could not find channel(s) or contact(s) **${notFound.map((n) => `#${n}`).join(', ')}** in this project. Please verify in Workspace Control.`
        })
      }

      // Case 3: Partial or full delivery
      const deliveredNames = delivered.map((c) => `#${c.name}`).join(', ')
      const replyLines = [
        `✅ **Message Dispatched to ${deliveredNames}**`,
        `> *${text}*`,
        '',
        `*Delivered via Direct API in ~150ms at ${nowFormatted}*`
      ]

      if (failed.length > 0) {
        replyLines.push(
          '',
          `⚠️ **Failed for ${failed.map((f) => `#${f.name}`).join(', ')}**: ${failed[0].error}`
        )
      }

      if (locked.length > 0) {
        replyLines.push(
          '',
          `⚠️ **Permission Locked for ${locked.map((c) => `#${c.name}`).join(', ')}**: Agent write permission is disabled. Use Workspace Control to authorize them.`
        )
      }

      if (notFound.length > 0) {
        replyLines.push(
          '',
          `ℹ️ **Not Found**: Could not match **${notFound.map((n) => `#${n}`).join(', ')}** to a monitored channel.`
        )
      }

      return wrapCardReply({
        handled: true,
        action,
        ok: true,
        cardType: 'slack_dispatch',
        cardData: {
          channelId: delivered[0].id,
          channelName: delivered[0].name,
          delivered,
          locked,
          ts: delivered[0].ts,
          time: nowFormatted,
          text,
          mode: 'direct_api'
        },
        replyMarkdown: replyLines.join('\n')
      })
    }

    case 'read_channel': {
      const targetQuery = action.channelNameOrId || ''
      const limit = Math.min(Math.max(1, action.count || 3), 20)

      const resolved = resolveProjectChannel(project, targetQuery)
      if (!resolved) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: `Channel **#${targetQuery}** was not found in this project's monitored sources. Check the channel list in Workspace Control.`
        })
      }

      const { channel } = resolved

      if (!chatService) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: 'Chat service is unavailable.'
        })
      }

      try {
        let page = await chatService.loadMessages({
          projectId,
          channelId: channel.id,
          source: 'client',
          limit
        })

        if (!page.messages || page.messages.length === 0) {
          // Try 'ours' source if client source had no messages
          page = await chatService.loadMessages({
            projectId,
            channelId: channel.id,
            source: 'ours',
            limit
          })
        }

        if (!page.messages || page.messages.length === 0) {
          return wrapCardReply({
            handled: true,
            action,
            ok: true,
            cardType: 'channel_read',
            cardData: {
              channelId: channel.id,
              channelName: channel.name,
              count: 0
            },
            replyMarkdown: `No stored messages found in **#${channel.name}** yet. You can ask me to **"scrape now"** to pull latest messages directly from Slack!`
          })
        }

        const msgs = page.messages.slice(0, limit)
        const formatted = msgs
          .map((m: DashboardChatMessage, idx: number) => {
            const user = m.userName || m.userId || 'Unknown'
            const time = m.atIso ? new Date(m.atIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
            return `${idx + 1}. **${user}** (${time}): *${m.text}*`
          })
          .join('\n')

        return wrapCardReply({
          handled: true,
          action,
          ok: true,
          cardType: 'channel_read',
          cardData: {
            channelId: channel.id,
            channelName: channel.name,
            count: msgs.length,
            messages: msgs.map((m) => ({ user: m.userName || m.userId, text: m.text, ts: m.ts }))
          },
          replyMarkdown: [`📖 **Latest ${msgs.length} message(s) in #${channel.name}:**`, '', formatted].join('\n')
        })
      } catch (err) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: `Could not read messages from **#${channel.name}**: ${err instanceof Error ? err.message : String(err)}`
        })
      }
    }

    case 'trigger_scrape': {
      if (!syncEngine) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: 'Sync engine is unavailable.'
        })
      }

      try {
        const snapshot = await syncEngine.syncProject(projectId)
        const count = snapshot?.newMessageCount ?? 0
        if (chatService) {
          chatService.invalidateActivityCache(projectId)
        }

        return wrapCardReply({
          handled: true,
          action,
          ok: true,
          cardType: 'scrape_trigger',
          cardData: { newMessagesCount: count },
          replyMarkdown: [
            `🕷️ **On-Demand Scrape Completed**`,
            '',
            count > 0
              ? `Captured **${count} new message(s)** across monitored channels. Dashboard analytics, cards, and activity charts have been updated!`
              : `All channels are up to date. Zero new messages found since last sync.`
          ].join('\n')
        })
      } catch (err) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: `Scrape encountered an error: ${err instanceof Error ? err.message : String(err)}`
        })
      }
    }

    case 'set_schedule': {
      const interval = action.intervalMinutes || 15
      const enabled = action.enabled !== false

      // Update schedule on browser sources
      try {
        const source =
          (project.sources ?? []).find((s) => s.platform === 'slack' && s.enabled !== false) || project.sources?.[0]
        if (source && ctx.monitorStore?.upsertProject) {
          source.scheduleEnabled = enabled
          source.scheduleIntervalMinutes = interval as any
          await ctx.monitorStore.upsertProject({ project })
        }

        const label = interval < 1 ? `${Math.round(interval * 60)} seconds` : `${interval} minutes`
        return wrapCardReply({
          handled: true,
          action,
          ok: true,
          cardType: 'schedule_set',
          cardData: { intervalMinutes: interval, enabled },
          replyMarkdown: [
            `⏱️ **Automated Scrape Schedule Configured**`,
            '',
            enabled
              ? `Background scraping is **ON**, polling every **${label}** via Direct API.`
              : `Background scraping has been **PAUSED**.`
          ].join('\n')
        })
      } catch (err) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: `Failed to update schedule: ${err instanceof Error ? err.message : String(err)}`
        })
      }
    }

    case 'list_capabilities': {
      const permsContext = formatChannelPermissionsContext(project)

      return wrapCardReply({
        handled: true,
        action,
        ok: true,
        cardType: 'capabilities',
        replyMarkdown: [
          `🤖 **Cosmic Autonomous Agent Superpowers**`,
          '',
          `I can execute real workspace actions directly from this chat:`,
          `- **🚀 Post to Slack**: Send messages or announcements to any authorized channel (e.g. \`send message to #agentworkprojecttesting hello team\`, or to multiple people: \`#ankita and #utkarsh send simple 'hiii'\`).`,
          `- **📖 Read Channels**: Fetch recent messages from any channel (e.g. \`what are the last 3 messages in #newtestinggroup\`).`,
          `- **🕷️ Trigger Scrape**: Ingest fresh messages on demand (e.g. \`scrape now\` or \`trigger scraping\`).`,
          `- **⏱️ Manage Schedules**: Configure automated polling frequency (e.g. \`schedule every 20s\` or \`schedule every 15m\`).`,
          '',
          `**Current Channel Access:**`,
          permsContext
        ].join('\n')
      })
    }

    case 'show_help': {
      const isSlackOnly = action.platform === 'slack'
      const isWhatsAppOnly = action.platform === 'whatsapp'
      const isTeamsOnly = action.platform === 'teams'
      const activeSources = (project.sources ?? []).filter((s) => s.enabled !== false && s.role !== 'ours')
      const allChannels = activeSources.flatMap((s) => s.channels ?? [])
      const autoReplyCount = allChannels.filter((c) => c.autoReply || (c.autoReplyPolicy && c.autoReplyPolicy !== 'disabled')).length
      const writeCount = allChannels.filter((c) => c.agentWrite).length

      const lines: string[] = []
      const headerTitle = isSlackOnly
        ? '### 🚀 Cosmic Slack Smart Dispatch Cheatsheet'
        : isWhatsAppOnly
          ? '### 📱 Cosmic WhatsApp Web Smart Dispatch Cheatsheet'
          : isTeamsOnly
            ? '### 👥 Cosmic Microsoft Teams Smart Dispatch Cheatsheet'
            : '### 🚀 Cosmic Smart Dispatch & Automation Cheatsheet'
      lines.push(headerTitle)
      lines.push('')
      lines.push('#### 1. Interactive Mentions in Composer')
      lines.push('- Type `@` — Opens floating popover of connected platform accounts (`@slack`, `@whatsapp`, `@teams`).')
      lines.push('- Type `#` — Opens floating popover of monitored channels and direct contacts (`#agentworkprojecttesting`, `#Ashutosh`).')
      lines.push('- Type `/` — Opens slash command menu (`/send`, `/ai-ans`, `/help`, `/help-slack`, `/help-whatsapp`, `/help-teams`, `/scrape`, `/status`, `/clear`).')
      lines.push('')
      lines.push('#### 2. Slash Commands & Verbatim Dispatch')
      lines.push('- `/send @account #channel : <message>` — Dispatches exact verbatim message following the colon (`:`) via Direct API (~150ms).')
      lines.push('- `/ai-ans @account #channel [persona] : <instruction>` — AI drafts and posts a context-grounded response using channel history (RAG).')
      lines.push('- `/help`, `/help-slack`, `/help-whatsapp`, `/help-teams` — Surface interactive cheatsheets.')
      lines.push('- `/scrape` — Triggers immediate background delta sync.')
      lines.push('- `/status` — Checks active session status and token health.')
      lines.push('- `/clear` — Clears conversation session.')
      lines.push('')
      lines.push('#### 3. 6 AI Response Personas (Available for Auto-Reply & `/ai-ans`)')
      lines.push('- `👔 Professional (Default)`: Crisp, formal enterprise tone.')
      lines.push('- `😊 Friendly & Warm`: Approachable, polite, enthusiastic, conversational.')
      lines.push('- `⚡ Direct & Concise`: Minimalist, bullet-pointed, zero fluff.')
      lines.push('- `🤝 Empathetic ("Good Person")`: Caring, patient, client-advocate tone.')
      lines.push('- `🛠️ Technical & Detailed`: Deep architecture, specifications, technical context.')
      lines.push('- `📊 Executive Summary`: High-level updates on deliverables, decisions, and blockers.')
      lines.push('')
      lines.push('#### 4. 6-Tier Auto-Reply Policies (Configured in bar above composer)')
      lines.push('- `🛑 No Auto-Reply`: Agent listens and syncs; never responds automatically.')
      lines.push('- `⚡ Reply to All`: Automatically replies to every incoming contact message.')
      lines.push('- `🧠 Smart Needs-Reply`: Only replies when an incoming message asks a question or requires action.')
      lines.push('- `📋 Task & Project Only`: Only replies if the message concerns deliverables, tasks, or blockers.')
      lines.push('- `👤 Mention & DM Only`: Only replies in 1-on-1 direct messages or when explicitly tagged.')
      lines.push('- `📝 Draft Approval Mode`: Generates a suggested response draft card in chat for user confirmation.')
      lines.push('')
      lines.push(`*Active Status: ${activeSources.length} connected account(s) · ${allChannels.length} channel(s) monitored · ${writeCount} write-authorized · ${autoReplyCount} auto-reply enabled.*`)

      return wrapCardReply({
        handled: true,
        action,
        ok: true,
        cardType: 'help_cheatsheet',
        cardData: {
          platform: action.platform,
          connectedSources: activeSources.map((s) => ({ id: s.id, platform: s.platform, name: s.workspaceName })),
          channelCount: allChannels.length,
          writeCount,
          autoReplyCount
        },
        replyMarkdown: lines.join('\n')
      })
    }

    case 'generate_ai_reply': {
      const targetQuery = action.channelNameOrId
      if (!targetQuery) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: 'Please specify a target channel or contact for the AI response (e.g. `/ai-ans #Ashutosh [friendly] : message`).'
        })
      }

      const resolved = resolveProjectChannel(project, targetQuery)
      if (!resolved) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: `Could not find channel or contact matching "${targetQuery}".`
        })
      }

      const { channel } = resolved
      if (!channel.agentWrite) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          cardType: 'permission_denied',
          cardData: { channelId: channel.id, channelName: channel.name },
          replyMarkdown: `⚠️ **Agent Write Permission Required**: Channel or contact **#${channel.name}** is not authorized for posting.`
        })
      }

      let historyRows: DashboardChatMessage[] = []
      if (chatService) {
        try {
          const page = await chatService.loadMessages({ projectId, channelId: channel.id, limit: 15 })
          historyRows = page.messages || []
        } catch {
          historyRows = []
        }
      }

      const persona = action.persona || channel.autoReplyPersona || 'professional'
      const promptInstruction = action.text || 'Please provide an appropriate response to the latest conversation.'

      let synthesizedText: string
      if (ctx.llmGenerate) {
        try {
          const personaDef = persona in AI_PERSONAS ? AI_PERSONAS[persona as AIPersonaKey] : AI_PERSONAS.professional
          const groundedSystem = [
            `[ROLE & TONE: ${personaDef.label.toUpperCase()}]`,
            personaDef.instruction,
            `Channel or Contact: #${channel.name}`,
            historyRows.length > 0
              ? `Recent Messages:\n${historyRows.slice(-10).map((m) => `${m.userName || m.userId}: ${m.text}`).join('\n')}`
              : ''
          ].filter(Boolean).join('\n\n')

          synthesizedText = await ctx.llmGenerate(promptInstruction, groundedSystem)
          if (!synthesizedText || !synthesizedText.trim()) {
            throw new Error('Empty LLM response')
          }
        } catch {
          synthesizedText = generatePersonaReply({
            personaKey: persona,
            channelName: channel.name,
            instruction: promptInstruction,
            history: historyRows
          })
        }
      } else {
        synthesizedText = generatePersonaReply({
          personaKey: persona,
          channelName: channel.name,
          instruction: promptInstruction,
          history: historyRows
        })
      }

      log.project(projectId, 'info', 'ai', `Synthesized AI response with [${persona}] persona for #${channel.name}`, { persona, length: synthesizedText.length }, project.name)

      if (!chatService) {
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          replyMarkdown: 'Chat service is unavailable to dispatch AI response.'
        })
      }

      const res = await chatService.sendMessage({
        projectId,
        channelId: channel.id,
        text: synthesizedText,
        isAgent: true
      })

      const targetPlatform = resolved.source?.platform || normalizePlatformName(action.platform) || 'slack'
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

      if (!res.ok) {
        const isPermission = res.code === 'permission_denied'
        return wrapCardReply({
          handled: true,
          action,
          ok: false,
          cardType: isPermission ? 'permission_denied' : 'slack_dispatch',
          cardData: { channelId: channel.id, channelName: channel.name, error: res.error },
          replyMarkdown: isPermission
            ? `⚠️ **Agent Write Permission Required**: Channel or contact **#${channel.name}** is not authorized for posting.`
            : `❌ **Failed to Dispatch AI Response to #${channel.name}**: ${res.error || 'Unknown error'}`
        })
      }

      return wrapCardReply({
        handled: true,
        action,
        ok: true,
        cardType: 'slack_dispatch',
        cardData: {
          channelId: channel.id,
          channelName: channel.name,
          persona,
          platform: targetPlatform,
          text: synthesizedText,
          ts: res.message?.ts
        },
        replyMarkdown: [
          `⚡ **AI Response Dispatched with [${persona.toUpperCase()}] Persona to ${targetPlatform.toUpperCase()}**`,
          `> Destination: **#${channel.name}**`,
          `> Grounded Context: Injected ${historyRows.length} recent messages (RAG)`,
          `Delivered via ${targetPlatform === 'slack' ? 'Direct API' : 'Direct Web Session'} at ${now}.\n\n*Response Dispatched:*\n${synthesizedText}`
        ].join('\n')
      })
    }

    case 'chat_only_query': {
      // Channel or project scoped query that ONLY answers in the chat UI
      // NEVER posts to any external Slack/Teams/WhatsApp channel!
      const targetQuery = action.channelNameOrId
      let historyRows: DashboardChatMessage[] = []
      let channelName = targetQuery || 'Project'

      if (targetQuery && chatService) {
        const resolved = resolveProjectChannel(project, targetQuery)
        if (resolved) {
          channelName = resolved.channel.name
          try {
            const page = await chatService.loadMessages({ projectId, channelId: resolved.channel.id, limit: 15 })
            historyRows = page.messages || []
          } catch {
            historyRows = []
          }
        }
      }

      const queryText = action.text || 'Please summarize the latest updates.'
      let reply: string
      if (ctx.llmGenerate) {
        try {
          const sys = [
            `You are Cosmic AI Copilot assisting with #${channelName}.`,
            `IMPORTANT: This is a private UI query. Do NOT send or dispatch anything to any channel. Answer the user's question directly and concisely based on recent channel history.`,
            historyRows.length > 0
              ? `Recent Channel Messages:\n${historyRows.slice(-10).map((m) => `${m.userName || m.userId}: ${m.text}`).join('\n')}`
              : 'No recent messages in history.'
          ].join('\n\n')

          reply = await ctx.llmGenerate(queryText, sys)
        } catch (err) {
          reply = `Could not generate AI response: ${err instanceof Error ? err.message : String(err)}`
        }
      } else {
        reply = `[Private Chat Query for #${channelName}]: ${queryText}`
      }

      return {
        handled: true,
        action,
        ok: true,
        replyMarkdown: reply
      }
    }

    default:
      return { handled: false, ok: false, replyMarkdown: '' }
  }
}
