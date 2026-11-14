import { describe, it, expect, beforeEach } from 'vitest'
import { PassiveNetworkMonitor } from '../../src/main/network/passive-network-monitor'

describe('PassiveNetworkMonitor', () => {
  let monitor: PassiveNetworkMonitor

  beforeEach(() => {
    monitor = new PassiveNetworkMonitor({ maxEntriesPerPartition: 50 })
  })

  it('records GET and POST requests with auth token extraction without DOM tampering', () => {
    monitor.recordRawRequest({
      partitionKey: 'persist:card-1',
      method: 'GET',
      url: 'https://slack.com/api/conversations.history?channel=C123',
      requestHeaders: {
        'authorization': 'Bearer xoxc-test-token-12345',
        'cookie': 'd=xoxd-test-cookie-abcde; other=value'
      },
      statusCode: 200,
      timestamp: Date.now()
    })

    const requests = monitor.getRequests('persist:card-1')
    expect(requests.length).toBe(1)
    expect(requests[0].method).toBe('GET')
    expect(requests[0].isPolling).toBe(false)
    expect(requests[0].hostname).toBe('slack.com')

    const tokens = monitor.getExtractedTokens('persist:card-1')
    expect(tokens.bearerToken).toBe('xoxc-test-token-12345')
    expect(tokens.slackClientToken).toBe('xoxc-test-token-12345')
    expect(tokens.slackCookie).toBe('xoxd-test-cookie-abcde')
  })

  it('detects recurring polling requests based on URL and intervals', () => {
    const now = Date.now()
    for (let i = 0; i < 4; i++) {
      monitor.recordRawRequest({
        partitionKey: 'persist:card-1',
        method: 'POST',
        url: 'https://teams.microsoft.com/api/v1/poll-messages',
        requestHeaders: {},
        statusCode: 200,
        timestamp: now + i * 5000 // every 5 seconds
      })
    }

    const requests = monitor.getRequests('persist:card-1')
    expect(requests.length).toBe(4)
    // The most recent request should be detected as polling
    const latest = requests[requests.length - 1]
    expect(latest.isPolling).toBe(true)
    expect(latest.pollIntervalSeconds).toBeCloseTo(5, 0)
  })

  it('caps buffer to maxEntriesPerPartition to prevent memory leaks', () => {
    for (let i = 0; i < 60; i++) {
      monitor.recordRawRequest({
        partitionKey: 'persist:card-overflow',
        method: 'GET',
        url: `https://api.example.com/item/${i}`,
        requestHeaders: {},
        statusCode: 200,
        timestamp: Date.now() + i
      })
    }

    const requests = monitor.getRequests('persist:card-overflow')
    expect(requests.length).toBe(50)
    expect(requests[requests.length - 1].url).toBe('https://api.example.com/item/59')
  })
})
