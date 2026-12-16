import type { Entry } from '../storage/store'

/**
 * Даты, в которые есть хотя бы одна запись.
 *
 * Нужен сетке месяца: под числом такого дня рисуется точка (SPEC 3.8).
 * Сделанные записи тоже считаются — день всё равно «с записями».
 */
export function datesWithEntries(
  entries: readonly Entry[],
): ReadonlySet<string> {
  return new Set(entries.map((entry) => entry.date))
}
