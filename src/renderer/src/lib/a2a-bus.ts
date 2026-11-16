export interface A2ATaskEvent {
  taskId: string
  fromAgent: 'xomni' | 'slack' | 'teams' | 'whatsapp'
  toAgent: 'slack' | 'teams' | 'whatsapp'
  projectId: string
  platform: string
  channel?: string
  command: 'send' | 'ai-ans' | 'read' | 'ask'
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

export function registerAgentOnline(agent: string): () => void {
  const current = onlineAgents.get(agent) ?? 0
  onlineAgents.set(agent, current + 1)
  return () => {
    const count = (onlineAgents.get(agent) ?? 1) - 1
    if (count <= 0) {
      onlineAgents.delete(agent)
    } else {
      onlineAgents.set(agent, count)
    }
  }
}

export function isAgentOnline(agent: string): boolean {
  return (onlineAgents.get(agent) ?? 0) > 0
}

export function emitA2ATask(event: A2ATaskEvent): void {
  const listeners = taskListeners.get(event.toAgent)
  if (listeners && listeners.size > 0) {
    for (const listener of listeners) {
      try {
        listener(event)
      } catch (err) {
        console.error(`[A2ABus] Error in task listener for ${event.toAgent}:`, err)
      }
    }
  }
}

export function subscribeA2ATasks(agent: string, listener: TaskListener): () => void {
  let set = taskListeners.get(agent)
  if (!set) {
    set = new Set()
    taskListeners.set(agent, set)
  }
  set.add(listener)

  return () => {
    const existing = taskListeners.get(agent)
    if (existing) {
      existing.delete(listener)
      if (existing.size === 0) {
        taskListeners.delete(agent)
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
