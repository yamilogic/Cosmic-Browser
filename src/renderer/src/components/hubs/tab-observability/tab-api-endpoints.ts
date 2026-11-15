import type { ApiEndpointSpec } from '../../../../../shared/tab-observability-types'
import type { ExtractedAuthTokens } from '../../../../../shared/network-contract'

export function getDefaultApiEndpoints(
  platform?: string | null,
  tokens?: ExtractedAuthTokens | null,
  tabTitle?: string,
  domain: string = 'workspace.local',
  origin: string = 'https://workspace.local',
  partitionKey?: string
): ApiEndpointSpec[] {
  const normalizedPlatform = (platform || '').toLowerCase()
  const authHeader = tokens?.bearerToken
    ? `Bearer ${tokens.bearerToken}`
    : tokens?.slackClientToken
      ? `Bearer ${tokens.slackClientToken}`
      : 'Bearer session-token-placeholder'

  if (normalizedPlatform === 'slack') {
    return [
      {
        id: 'slack-read-conversations',
        name: 'conversations.history',
        category: 'READ',
        method: 'GET',
        url: 'https://slack.com/api/conversations.history?channel=C0123456789&limit=50',
        description: 'Fetches recent unread channel messages and thread updates for agent context ingestion.',
        agentUsage: 'Triggered passively by background sync poller every 15s to ingest customer queries into vector memory.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json; charset=utf-8'
        },
        callCount: 142
      },
      {
        id: 'slack-read-counts',
        name: 'client.counts',
        category: 'POLLING',
        method: 'GET',
        url: 'https://slack.com/api/client.counts?include_threads=true',
        description: 'Lightweight unread badge counter polled periodically to detect new active conversations.',
        agentUsage: 'Passive heartbeat poller. Runs with +/- 3.5s jitter to avoid ban detection and rate limit exhaustion.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json'
        },
        callCount: 618
      },
      {
        id: 'slack-write-post',
        name: 'chat.postMessage',
        category: 'WRITE',
        method: 'POST',
        url: 'https://slack.com/api/chat.postMessage',
        description: 'Dispatches autonomous agent response directly into the specified Slack channel.',
        agentUsage: 'Autonomous write endpoint. Invoked by Copilot auto-reply policy when message meets confidence threshold.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json; charset=utf-8'
        },
        sampleBody: JSON.stringify(
          {
            channel: 'C0123456789',
            text: `Acknowledged by ${tabTitle || 'Cosmic Agent'}. Investigating deployment telemetry now.`
          },
          null,
          2
        ),
        callCount: 12
      },
      {
        id: 'slack-update-chat',
        name: 'chat.update',
        category: 'UPDATE',
        method: 'POST',
        url: 'https://slack.com/api/chat.update',
        description: 'Updates an existing message payload with refined analysis, charts, or status badges.',
        agentUsage: 'Used by agent to upgrade in-flight messages from "Processing..." to complete analytical summaries.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json; charset=utf-8'
        },
        sampleBody: JSON.stringify(
          {
            channel: 'C0123456789',
            ts: '1700000000.000100',
            text: 'Analysis Complete: All 4 cloud clusters operational.'
          },
          null,
          2
        ),
        callCount: 4
      },
      {
        id: 'slack-delete-chat',
        name: 'chat.delete',
        category: 'DELETE',
        method: 'POST',
        url: 'https://slack.com/api/chat.delete',
        description: 'Revokes or cleans temporary diagnostic notifications or ephemeral notices.',
        agentUsage: 'Invoked during session cleanup or rollback routines when user requests conversation reset.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json; charset=utf-8'
        },
        sampleBody: JSON.stringify(
          {
            channel: 'C0123456789',
            ts: '1700000000.000100'
          },
          null,
          2
        ),
        callCount: 1
      }
    ]
  }

  if (normalizedPlatform === 'whatsapp') {
    return [
      {
        id: 'wa-read-messages',
        name: 'chat.getMessages',
        category: 'READ',
        method: 'GET',
        url: 'https://web.whatsapp.com/api/chat/messages?chatId=123456789@c.us&count=30',
        description: 'Extracts WhatsApp chat thread updates from WhatsApp Web partitioned store.',
        agentUsage: 'Passive scraper extracts customer questions for CRM sync and auto-reply dispatch.',
        headers: {
          'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
          'Content-Type': 'application/json'
        },
        callCount: 98
      },
      {
        id: 'wa-poll-sync',
        name: 'sync.heartbeat',
        category: 'POLLING',
        method: 'GET',
        url: 'https://web.whatsapp.com/api/sync/heartbeat',
        description: 'Maintains authenticated WebSocket session keepalive without page refresh.',
        agentUsage: 'Keepalive heartbeat preventing QR code logouts and stale session timeouts.',
        headers: {
          'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
          'Content-Type': 'application/json'
        },
        callCount: 412
      },
      {
        id: 'wa-write-send',
        name: 'chat.sendMessage',
        category: 'WRITE',
        method: 'POST',
        url: 'https://web.whatsapp.com/api/chat/sendMessage',
        description: 'Sends direct autonomous response to WhatsApp contact or group chat.',
        agentUsage: 'Autonomous auto-reply worker dispatches human-paced response with 8-12s randomized typing delay.',
        headers: {
          'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
          'Content-Type': 'application/json'
        },
        sampleBody: JSON.stringify(
          {
            chatId: '123456789@c.us',
            message: 'Hello! I am reviewing your request and will follow up shortly.'
          },
          null,
          2
        ),
        callCount: 8
      },
      {
        id: 'wa-update-react',
        name: 'chat.sendReaction',
        category: 'UPDATE',
        method: 'POST',
        url: 'https://web.whatsapp.com/api/chat/sendReaction',
        description: 'Adds emoji reaction to WhatsApp message for instant acknowledgement.',
        agentUsage: 'Immediately reacts with 👍 or 👀 when inquiry received to indicate agent acknowledgement.',
        headers: {
          'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
          'Content-Type': 'application/json'
        },
        sampleBody: JSON.stringify({ messageId: 'wamid.HB12345', emoji: '👍' }, null, 2),
        callCount: 5
      },
      {
        id: 'wa-delete-message',
        name: 'chat.revokeMessage',
        category: 'DELETE',
        method: 'DELETE',
        url: 'https://web.whatsapp.com/api/chat/messages/wamid.HB12345',
        description: 'Deletes sent message for everyone within the allowed time window.',
        agentUsage: 'Used by safety supervisor if agent generated response violates guardrail policy.',
        headers: {
          'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
          'Content-Type': 'application/json'
        },
        callCount: 0
      }
    ]
  }

  if (normalizedPlatform === 'teams') {
    return [
      {
        id: 'teams-read-channels',
        name: 'teams.channels.list',
        category: 'READ',
        method: 'GET',
        url: 'https://teams.microsoft.com/api/v1.0/channels',
        description: 'Retrieves all joined Microsoft Teams channels and thread topics.',
        agentUsage: 'Populates active channels list for automated project monitoring and mention ingestion.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json'
        },
        callCount: 45
      },
      {
        id: 'teams-poll-notifications',
        name: 'notifications.poll',
        category: 'POLLING',
        method: 'GET',
        url: 'https://teams.microsoft.com/api/v1.0/notifications/poll',
        description: 'Polls for incoming @mentions, direct chat pings, and thread replies.',
        agentUsage: 'Monitors Teams notifications with pacing filter to prevent bot detection flags.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json'
        },
        callCount: 380
      },
      {
        id: 'teams-write-reply',
        name: 'teams.messages.send',
        category: 'WRITE',
        method: 'POST',
        url: 'https://teams.microsoft.com/api/v1.0/messages',
        description: 'Posts autonomous response to Teams channel thread or direct chat.',
        agentUsage: 'Dispatches drafted summaries and answers to team queries based on project documents.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json'
        },
        sampleBody: JSON.stringify(
          {
            content: 'Here is the project status update requested.',
            contentType: 'text'
          },
          null,
          2
        ),
        callCount: 6
      },
      {
        id: 'teams-update-message',
        name: 'teams.messages.update',
        category: 'UPDATE',
        method: 'PATCH',
        url: 'https://teams.microsoft.com/api/v1.0/messages/msg-12345',
        description: 'Modifies an existing posted Teams Adaptive Card or formatted summary.',
        agentUsage: 'Updates in-place project cards as ongoing background tasks finish.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json'
        },
        sampleBody: JSON.stringify({ content: 'Status: Completed 100%' }, null, 2),
        callCount: 2
      },
      {
        id: 'teams-delete-message',
        name: 'teams.messages.delete',
        category: 'DELETE',
        method: 'DELETE',
        url: 'https://teams.microsoft.com/api/v1.0/messages/msg-12345',
        description: 'Removes posted message or temporary status card.',
        agentUsage: 'Triggered during thread cleanup or test teardown.',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json'
        },
        callCount: 0
      }
    ]
  }

  // Generic Website / Webview Tab
  return [
    {
      id: 'web-read-feed',
      name: 'site.content.read',
      category: 'READ',
      method: 'GET',
      url: `${origin}/api/v1/content?limit=25`,
      description: `Reads structured API or HTML feed for ${domain}.`,
      agentUsage: 'Autonomous context crawler ingesting web page data for cross-project search.',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Cosmic/1.0'
      },
      callCount: 32
    },
    {
      id: 'web-poll-health',
      name: 'site.health.poll',
      category: 'POLLING',
      method: 'GET',
      url: `${origin}/api/v1/health`,
      description: `Monitors availability and changes on ${domain}.`,
      agentUsage: 'Passive health checker ensuring target site session remains active and operational.',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Cosmic/1.0'
      },
      callCount: 154
    },
    {
      id: 'web-write-action',
      name: 'site.action.trigger',
      category: 'WRITE',
      method: 'POST',
      url: `${origin}/api/v1/actions`,
      description: `Submits autonomous action or form payload to ${domain}.`,
      agentUsage: 'Invoked by autonomous agent when web form automation or data export is executed.',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Cosmic/1.0'
      },
      sampleBody: JSON.stringify({ action: 'trigger_sync', timestamp: Date.now() }, null, 2),
      callCount: 3
    },
    {
      id: 'web-update-config',
      name: 'site.config.update',
      category: 'UPDATE',
      method: 'PUT',
      url: `${origin}/api/v1/preferences`,
      description: `Updates session preferences or webhook endpoints on ${domain}.`,
      agentUsage: 'Adjusts notification settings and sync hooks for this webview tab.',
      headers: {
        'Content-Type': 'application/json'
      },
      sampleBody: JSON.stringify({ notifications: true, theme: 'dark' }, null, 2),
      callCount: 1
    },
    {
      id: 'web-delete-cache',
      name: 'site.session.delete',
      category: 'DELETE',
      method: 'DELETE',
      url: `${origin}/api/v1/sessions/current`,
      description: `Terminates active session or clears remote cookies on ${domain}.`,
      agentUsage: 'Used during safe logout or profile reset to prevent credential leak.',
      headers: {
        'Content-Type': 'application/json'
      },
      callCount: 0
    }
  ]
}
