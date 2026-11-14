import { describe, it, expect, vi } from 'vitest'
import { emitXomniSync, subscribeXomniSync, type XomniSyncEvent } from '../../src/renderer/src/components/dashboard/xomni-sync'

describe('Xomni Real-Time Sync Bus', () => {
  it('broadcasts user message events across subscribers', () => {
    const listenerA = vi.fn()
    const listenerB = vi.fn()

    const unsubA = subscribeXomniSync(listenerA)
    const unsubB = subscribeXomniSync(listenerB)

    const event: XomniSyncEvent = {
      projectId: 'proj-1',
      type: 'user-message',
      payload: {
        id: 'msg-1',
        role: 'user',
        authorName: 'You',
        content: 'Hello Xomni',
        atIso: new Date().toISOString()
      }
    }

    emitXomniSync(event)

    expect(listenerA).toHaveBeenCalledTimes(1)
    expect(listenerA).toHaveBeenCalledWith(event)
    expect(listenerB).toHaveBeenCalledTimes(1)
    expect(listenerB).toHaveBeenCalledWith(event)

    unsubA()

    emitXomniSync({
      projectId: 'proj-1',
      type: 'clear-chat'
    })

    expect(listenerA).toHaveBeenCalledTimes(1)
    expect(listenerB).toHaveBeenCalledTimes(2)

    unsubB()
  })

  it('handles errors inside listeners without breaking subsequent listeners', () => {
    const errorListener = vi.fn().mockImplementation(() => {
      throw new Error('boom')
    })
    const goodListener = vi.fn()

    const unsubErr = subscribeXomniSync(errorListener)
    const unsubGood = subscribeXomniSync(goodListener)

    expect(() => {
      emitXomniSync({
        projectId: 'proj-2',
        type: 'clear-chat'
      })
    }).not.toThrow()

    expect(errorListener).toHaveBeenCalledTimes(1)
    expect(goodListener).toHaveBeenCalledTimes(1)

    unsubErr()
    unsubGood()
  })
})
