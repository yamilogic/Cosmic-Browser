/** Insert a message, or replace the one with the same id (a status update must not duplicate a card). */
export function upsertById<T extends { id: string }>(list: T[], message: T): T[] {
  const at = list.findIndex((m) => m.id === message.id)
  if (at < 0) return [...list, message]
  const next = list.slice()
  next[at] = message
  return next
}
