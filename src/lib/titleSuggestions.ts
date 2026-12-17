/**
 * Подсказки названий из истории (SPEC 3.10).
 *
 * Названия берутся из уже существующих записей: каждое по одному разу,
 * частые — первыми. Поиск идёт по началу любого слова и не зависит от регистра.
 */

import type { Entry } from '../storage/store'

const DEFAULT_LIMIT = 6

/** Слова разделяем пробелами и знаками: «Маникюр + гель» → «маникюр», «гель». */
const WORD_SEPARATOR = /[^\p{L}\p{N}]+/u

/** Уникальные названия из записей: частые — первыми, при равенстве — по алфавиту. */
export function titleHistory(entries: readonly Entry[]): string[] {
  const counts = new Map<string, number>()

  for (const entry of entries) {
    counts.set(entry.title, (counts.get(entry.title) ?? 0) + 1)
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'))
    .map(([title]) => title)
}

function matchesByWordStart(title: string, needle: string): boolean {
  const lowerTitle = title.toLocaleLowerCase('ru')
  if (lowerTitle.startsWith(needle)) return true

  return lowerTitle
    .split(WORD_SEPARATOR)
    .some((word) => word.length > 0 && word.startsWith(needle))
}

/**
 * Подсказки по началу слова: регистр не важен,
 * уже введённое целиком название снова не предлагается.
 *
 * Закреплённые названия идут первыми, в порядке закрепления, даже если
 * введённая буква с ними не совпадает (SPEC 3.10). Остальные — из истории
 * по совпадению начала любого слова; лимит общий.
 */
export function suggestTitles(
  titles: readonly string[],
  query: string,
  limit: number = DEFAULT_LIMIT,
  pinned: readonly string[] = [],
): string[] {
  const trimmed = query.trim()
  if (trimmed.length === 0 || limit <= 0) return []

  const needle = trimmed.toLocaleLowerCase('ru')
  const suggestions: string[] = []
  const seen = new Set<string>()

  const add = (title: string): boolean => {
    if (title === trimmed || seen.has(title)) return false
    seen.add(title)
    suggestions.push(title)
    return suggestions.length >= limit
  }

  for (const title of pinned) {
    if (add(title)) return suggestions
  }

  for (const title of titles) {
    if (title === trimmed || seen.has(title)) continue
    if (!matchesByWordStart(title, needle)) continue
    if (add(title)) break
  }

  return suggestions
}
