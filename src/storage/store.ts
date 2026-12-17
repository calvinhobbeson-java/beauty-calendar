/**
 * Модель данных и хранилище.
 *
 * Всё лежит в localStorage одним JSON-объектом с номером версии схемы,
 * чтобы будущие обновления приложения не теряли записи.
 */

/** Ключ в localStorage. Менять нельзя: под ним живут данные пользователя. */
export const STORAGE_KEY = 'beauty-calendar:state'

export const SCHEMA_VERSION = 1

export interface Entry {
  id: string
  /** Локальная дата дня: YYYY-MM-DD. */
  date: string
  /** Время процедуры: HH:MM, если задано. */
  time?: string
  /** Название процедуры. */
  title: string
  /** Заметка: мастер, салон, что взять с собой. */
  note?: string
  /** Сделано ли. */
  done: boolean
  /** Серия повторов: общий идентификатор у всех записей серии. */
  seriesId?: string
  createdAt: string
  updatedAt: string
}

/** Цвета дней: дата YYYY-MM-DD → идентификатор цвета из палитры. */
export type DayColors = Record<string, string>

export interface CalendarState {
  version: number
  entries: Entry[]
  dayColors: DayColors
  /**
   * Закреплённые частые названия (SPEC 3.10), в порядке закрепления.
   * Поле необязательное: данные без него читаются как есть, а пустой список
   * не пишется — старые записи остаются прежнего вида.
   */
  pinnedTitles?: string[]
}

export interface ParseOutcome {
  state: CalendarState
  /** Человеческое описание проблемы или null, если всё прочитано чисто. */
  warning: string | null
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const COLOR_ID = /^[a-z][a-z-]{0,23}$/

export function emptyState(): CalendarState {
  return { version: SCHEMA_VERSION, entries: [], dayColors: {} }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Проверяет локальную дату YYYY-MM-DD: и формат, и реальность дня. */
export function isValidISODate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = ISO_DATE.exec(value)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

function normalizeEntry(raw: unknown): Entry | null {
  if (!isPlainObject(raw)) return null

  const { id, date, time, title, note, done, seriesId } = raw

  if (typeof id !== 'string' || id.length === 0) return null
  if (!isValidISODate(date)) return null
  if (typeof title !== 'string' || title.trim().length === 0) return null
  if (typeof done !== 'boolean') return null
  if (time !== undefined && (typeof time !== 'string' || !TIME.test(time))) {
    return null
  }
  if (note !== undefined && (typeof note !== 'string' || note.trim().length === 0)) {
    return null
  }
  if (
    seriesId !== undefined &&
    (typeof seriesId !== 'string' || seriesId.length === 0)
  ) {
    return null
  }

  const now = new Date().toISOString()
  const createdAt =
    typeof raw.createdAt === 'string' && raw.createdAt.length > 0
      ? raw.createdAt
      : now
  const updatedAt =
    typeof raw.updatedAt === 'string' && raw.updatedAt.length > 0
      ? raw.updatedAt
      : createdAt

  const entry: Entry = {
    id,
    date,
    title: title.trim(),
    done,
    createdAt,
    updatedAt,
  }
  if (time !== undefined) entry.time = time
  if (note !== undefined) entry.note = note.trim()
  if (seriesId !== undefined) entry.seriesId = seriesId

  return entry
}

function normalizeDayColors(raw: unknown): {
  dayColors: DayColors
  dropped: number
} {
  const dayColors: DayColors = {}
  if (!isPlainObject(raw)) {
    return { dayColors, dropped: 0 }
  }

  let dropped = 0
  for (const [date, color] of Object.entries(raw)) {
    if (isValidISODate(date) && typeof color === 'string' && COLOR_ID.test(color)) {
      dayColors[date] = color
    } else {
      dropped += 1
    }
  }
  return { dayColors, dropped }
}

function normalizePinnedTitles(raw: unknown): {
  pinnedTitles: string[]
  dropped: number
} {
  const pinnedTitles: string[] = []
  if (raw === undefined) return { pinnedTitles, dropped: 0 }
  if (!Array.isArray(raw)) return { pinnedTitles, dropped: 1 }

  let dropped = 0
  for (const value of raw) {
    if (typeof value === 'string' && value.trim().length > 0) {
      const clean = value.trim()
      if (!pinnedTitles.includes(clean)) pinnedTitles.push(clean)
    } else {
      dropped += 1
    }
  }
  return { pinnedTitles, dropped }
}

export function parseState(raw: string | null): ParseOutcome {
  if (raw === null) {
    return { state: emptyState(), warning: null }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return {
      state: emptyState(),
      warning: 'Данные повреждены — календарь открыт пустым.',
    }
  }

  if (!isPlainObject(parsed)) {
    return {
      state: emptyState(),
      warning: 'Данные повреждены — календарь открыт пустым.',
    }
  }

  const version = parsed.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return {
      state: emptyState(),
      warning: 'Данные повреждены — календарь открыт пустым.',
    }
  }

  if (version > SCHEMA_VERSION) {
    return {
      state: emptyState(),
      warning:
        'Данные сохранены более новой версией приложения. Обновите приложение — записи не показаны.',
    }
  }

  const rawEntries = parsed.entries
  const entries: Entry[] = []
  let droppedEntries = 0

  if (Array.isArray(rawEntries)) {
    for (const rawEntry of rawEntries) {
      const entry = normalizeEntry(rawEntry)
      if (entry) {
        entries.push(entry)
      } else {
        droppedEntries += 1
      }
    }
  } else if (rawEntries !== undefined) {
    droppedEntries += 1
  }

  const { dayColors, dropped: droppedColors } = normalizeDayColors(parsed.dayColors)
  const { pinnedTitles, dropped: droppedPins } = normalizePinnedTitles(parsed.pinnedTitles)

  const warnings: string[] = []
  if (droppedEntries > 0) {
    warnings.push(`Повреждённые записи пропущены: ${droppedEntries}.`)
  }
  if (droppedColors > 0) {
    warnings.push(`Повреждённые цвета дней пропущены: ${droppedColors}.`)
  }
  if (droppedPins > 0) {
    warnings.push(
      `Повреждённые закреплённые названия пропущены: ${droppedPins}.`,
    )
  }

  const state: CalendarState = { version: SCHEMA_VERSION, entries, dayColors }
  if (pinnedTitles.length > 0) state.pinnedTitles = pinnedTitles

  return {
    state,
    warning: warnings.length > 0 ? warnings.join(' ') : null,
  }
}

export function serializeState(state: CalendarState): string {
  return JSON.stringify(state)
}

export function createStore(storage: StorageLike) {
  return {
    load(): ParseOutcome {
      return parseState(storage.getItem(STORAGE_KEY))
    },
    save(state: CalendarState): void {
      storage.setItem(STORAGE_KEY, serializeState(state))
    },
  }
}
