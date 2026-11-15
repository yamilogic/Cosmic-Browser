import { describe, expect, it } from 'vitest'
import {
  emitA2AResult,
  emitA2ATask,
  isAgentOnline,
  registerAgentOnline,
  subscribeA2AResult,
  subscribeA2ATasks,
  A2AResultEvent,
  A2ATaskEvent
} from '../../src/renderer/src/lib/a2a-bus'

describe('A2A Protocol Event Bus', () => {
  it('manages agent online presence correctly', () => {
    expect(isAgentOnline('slack')).toBe(false)
    const unregister1 = registerAgentOnline('slack')
    expect(isAgentOnline('slack')).toBe(true)

    const unregister2 = registerAgentOnline('slack')
    expect(isAgentOnline('slack')).toBe(true)

    unregister1()
    expect(isAgentOnline('slack')).toBe(true)

    unregister2()
    expect(isAgentOnline('slack')).toBe(false)
  })

  it('delivers task from parent supervisor to subscribed child agent', () => {
    const receivedTasks: A2ATaskEvent[] = []
    const unsub = subscribeA2ATasks('slack', (task) => {
      receivedTasks.push(task)
    })

    const task: A2ATaskEvent = {
      taskId: 'test-task-1',
      fromAgent: 'xomni',
      toAgent: 'slack',
      projectId: 'proj-1',
      platform: 'slack',
      channel: 'agentworkprojecttesting',
      command: 'send',
      text: 'hii',
      createdAt: new Date().toISOString()
    }

    emitA2ATask(task)

    expect(receivedTasks).toHaveLength(1)
    expect(receivedTasks[0].taskId).toBe('test-task-1')
    expect(receivedTasks[0].channel).toBe('agentworkprojecttesting')
    expect(receivedTasks[0].text).toBe('hii')

    unsub()
  })

  it('delivers completed result from child agent back to parent supervisor', () => {
    const receivedResults: A2AResultEvent[] = []
    const unsub = subscribeA2AResult('task-123', (res) => {
      receivedResults.push(res)
    })

    const result: A2AResultEvent = {
      taskId: 'task-123',
      fromAgent: 'slack',
      toAgent: 'xomni',
      ok: true,
      summary: 'Delivered "hii" to #agentworkprojecttesting',
      completedAt: new Date().toISOString()
    }

    emitA2AResult(result)

    expect(receivedResults).toHaveLength(1)
    expect(receivedResults[0].taskId).toBe('task-123')
    expect(receivedResults[0].ok).toBe(true)
    expect(receivedResults[0].summary).toContain('Delivered')

    unsub()
  })
})
