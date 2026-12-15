import type { Entry } from '../storage/store'

/** Записи выбранного дня, в исходном порядке. */
export function entriesForDay(entries: readonly Entry[], date: string): Entry[] {
  return entries.filter((entry) => entry.date === date)
}

/** По времени: утренние выше, записи без времени — в конце. */
export function sortByTime(entries: readonly Entry[]): Entry[] {
  return [...entries].sort((a, b) => {
    if (a.time && b.time) {
      if (a.time !== b.time) {
        return a.time < b.time ? -1 : 1
      }
      return a.createdAt.localeCompare(b.createdAt)
    }
    if (a.time) return -1
    if (b.time) return 1
    return a.createdAt.localeCompare(b.createdAt)
  })
}
