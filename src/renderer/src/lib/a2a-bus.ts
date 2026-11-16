export interface A2ATaskEvent {
  taskId: string
  fromAgent: 'xomni' | 'slack' | 'teams' | 'whatsapp'
  toAgent: 'slack' | 'teams' | 'whatsapp'
  projectId: string
  platform: string
  channel?: string
  command: 'send' | 'ai-ans' | 'read' | 'ask'
  /** Resolved target channel id (set by the dispatcher once the channel is known). */
  channelId?: string
  status?: 'pending' | 'running' | 'done' | 'failed'
  text?: string
  persona?: string
  createdAt: string
}

export interface A2AResultEvent {
  taskId: string
  fromAgent: 'slack' | 'teams' | 'whatsapp'
  toAgent: 'xomni'
  ok: boolean
  summary: string
  detail?: string
  completedAt: string
}

type TaskListener = (event: A2ATaskEvent) => void
type ResultListener = (event: A2AResultEvent) => void

const taskListeners = new Map<string, Set<TaskListener>>()
const resultListeners = new Map<string, Set<ResultListener>>()
const onlineAgents = new Map<string, number>()

/**
 * Bus key: an agent, optionally scoped to ONE project. A scoped child ("slack of project A") never
 * sees tasks of project B; unscoped listeners keep the legacy "any project" behaviour.
 */
const keyOf = (agent: string, projectId?: string): string => (projectId ? `${projectId}::${agent}` : agent)

export function registerAgentOnline(agent: string, projectId?: string): () => void {
  const key = keyOf(agent, projectId)
  const current = onlineAgents.get(key) ?? 0
  onlineAgents.set(key, current + 1)
  return () => {
    const count = (onlineAgents.get(key) ?? 1) - 1
    if (count <= 0) {
      onlineAgents.delete(key)
    } else {
      onlineAgents.set(key, count)
    }
  }
}

export function isAgentOnline(agent: string, projectId?: string): boolean {
  return (onlineAgents.get(keyOf(agent, projectId)) ?? 0) > 0
}

export function emitA2ATask(event: A2ATaskEvent): void {
  const targets = [taskListeners.get(event.toAgent), taskListeners.get(keyOf(event.toAgent, event.projectId))]
  for (const listeners of targets) {
    if (!listeners) continue
    for (const listener of listeners) {
      try {
        listener(event)
      } catch (err) {
        console.error(`[A2ABus] Error in task listener for ${event.toAgent}:`, err)
      }
    }
  }
}

export function subscribeA2ATasks(agent: string, listener: TaskListener, projectId?: string): () => void {
  const key = keyOf(agent, projectId)
  let set = taskListeners.get(key)
  if (!set) {
    set = new Set()
    taskListeners.set(key, set)
  }
  set.add(listener)

  return () => {
    const existing = taskListeners.get(key)
    if (existing) {
      existing.delete(listener)
      if (existing.size === 0) {
        taskListeners.delete(key)
      }
    }
  }
}

export function emitA2AResult(event: A2AResultEvent): void {
  const listeners = resultListeners.get(event.taskId)
  if (listeners && listeners.size > 0) {
    for (const listener of listeners) {
      try {
        listener(event)
      } catch (err) {
        console.error(`[A2ABus] Error in result listener for ${event.taskId}:`, err)
      }
    }
  }
}

export function subscribeA2AResult(taskId: string, listener: ResultListener): () => void {
  let set = resultListeners.get(taskId)
  if (!set) {
    set = new Set()
    resultListeners.set(taskId, set)
  }
  set.add(listener)

  return () => {
    const existing = resultListeners.get(taskId)
    if (existing) {
      existing.delete(listener)
      if (existing.size === 0) {
        resultListeners.delete(taskId)
      }
    }
  }
}
