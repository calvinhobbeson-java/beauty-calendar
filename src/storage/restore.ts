import { BACKUP_APP } from './backup'
import {
  parseState,
  SCHEMA_VERSION,
  type CalendarState,
} from './store'

/**
 * Восстановление календаря из файла резервной копии (SPEC 3.13).
 *
 * Копия проверяется целиком до применения: битый или чужой файл даёт
 * понятную ошибку, а текущие данные остаются нетронутыми.
 */
export type RestoreOutcome =
  | { ok: true; state: CalendarState }
  | { ok: false; error: string }

const DAMAGED_FORMAT = 'Файл повреждён: неверный формат копии.'
const DAMAGED_DATA = 'Файл повреждён: данные копии не прошли проверку.'

function fail(error: string): RestoreOutcome {
  return { ok: false, error }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Читает текст файла копии и возвращает состояние календаря или ошибку. */
export function parseBackup(text: string): RestoreOutcome {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return fail('Не удалось прочитать файл: внутри не JSON.')
  }

  if (!isPlainObject(parsed)) return fail(DAMAGED_FORMAT)
  if (parsed.app !== BACKUP_APP) {
    return fail('Это не файл резервной копии Beauty Calendar.')
  }

  const version = parsed.version
  if (
    typeof version !== 'number' ||
    !Number.isInteger(version) ||
    version < 1
  ) {
    return fail(DAMAGED_FORMAT)
  }
  if (version > SCHEMA_VERSION) {
    return fail(
      'Файл создан более новой версией приложения. Обновите приложение, чтобы восстановить копию.',
    )
  }

  if (!Array.isArray(parsed.entries)) return fail(DAMAGED_FORMAT)
  if (!isPlainObject(parsed.dayColors)) return fail(DAMAGED_FORMAT)
  if (parsed.pinnedTitles !== undefined && !Array.isArray(parsed.pinnedTitles)) {
    return fail(DAMAGED_FORMAT)
  }

  // Проверяем записи, цвета и закрепления теми же правилами, что и localStorage:
  // любое предупреждение значит, что часть копии повреждена и применять её нельзя.
  const outcome = parseState(
    JSON.stringify({
      version,
      entries: parsed.entries,
      dayColors: parsed.dayColors,
      pinnedTitles: parsed.pinnedTitles,
    }),
  )
  if (outcome.warning) return fail(DAMAGED_DATA)

  return { ok: true, state: outcome.state }
}
