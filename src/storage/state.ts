import type { CalendarState, Entry } from './store'
import { isValidISODate } from './store'
import { findDayColor } from '../ui/tokens'
import { seriesDates, validateRepeat, type RepeatRule } from '../lib/repeat'

/** То, что вводится в форме: без служебных полей записи. */
export interface EntryDraft {
  date: string
  title: string
  time?: string
  note?: string
  /** Настройка повтора при создании записи (SPEC 3.11). */
  repeat?: RepeatRule
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function normalizeDraft(draft: EntryDraft): EntryDraft {
  const title = draft.title.trim()
  if (title.length === 0) {
    throw new Error('Название процедуры не может быть пустым')
  }

  const time = draft.time?.trim()
  if (time && !TIME.test(time)) {
    throw new Error('Время должно быть в формате ЧЧ:ММ')
  }

  const note = draft.note?.trim()
  const normalized: EntryDraft = { date: draft.date, title }
  if (time) normalized.time = time
  if (note) normalized.note = note

  if (draft.repeat) {
    const repeat = {
      every: draft.repeat.every,
      unit: draft.repeat.unit,
      until: draft.repeat.until.trim(),
    }
    const error = validateRepeat(repeat, draft.date)
    if (error) throw new Error(error)
    normalized.repeat = repeat
  }

  return normalized
}

/**
 * Добавляет запись в конец списка. Возвращает новое состояние.
 * Если задан повтор (SPEC 3.11), создаёт записи на все даты серии
 * с общим seriesId.
 */
export function addEntry(
  state: CalendarState,
  draft: EntryDraft,
  now: Date = new Date(),
): CalendarState {
  const clean = normalizeDraft(draft)
  const timestamp = now.toISOString()
  const dates = clean.repeat ? seriesDates(clean.date, clean.repeat) : [clean.date]
  const seriesId = clean.repeat ? createId() : undefined

  const added = dates.map((date): Entry => {
    const entry: Entry = {
      id: createId(),
      date,
      title: clean.title,
      done: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    if (clean.time) entry.time = clean.time
    if (clean.note) entry.note = clean.note
    if (seriesId) entry.seriesId = seriesId
    return entry
  })

  return { ...state, entries: [...state.entries, ...added] }
}

/**
 * Обновляет запись по идентификатору.
 * Неизвестный идентификатор — состояние возвращается без изменений.
 */export function updateEntry(
  state: CalendarState,
  id: string,
  draft: EntryDraft,
  now: Date = new Date(),
): CalendarState {
  const current = state.entries.find((entry) => entry.id === id)
  if (!current) return state

  const clean = normalizeDraft(draft)
  const updated: Entry = {
    ...current,
    date: clean.date,
    title: clean.title,
    updatedAt: now.toISOString(),
  }

  if (clean.time) {
    updated.time = clean.time
  } else {
    delete updated.time
  }

  if (clean.note) {
    updated.note = clean.note
  } else {
    delete updated.note
  }

  return {
    ...state,
    entries: state.entries.map((entry) => (entry.id === id ? updated : entry)),
  }
}

/** Область правки или удаления записи серии (SPEC 3.12). */
export type SeriesScope = 'one' | 'series'

/** Сколько записей в серии; без seriesId или для неизвестной серии — 0. */
export function seriesSize(state: CalendarState, seriesId?: string): number {
  if (!seriesId) return 0
  return state.entries.filter((entry) => entry.seriesId === seriesId).length
}

/**
 * Применяет правку ко всем записям серии (SPEC 3.12): название, время и заметка
 * меняются у каждой даты, а сами даты, id, отметки «сделано» и seriesId остаются.
 * Запись без серии и неизвестный id обрабатываются как в updateEntry.
 */
export function updateEntrySeries(
  state: CalendarState,
  id: string,
  draft: EntryDraft,
  now: Date = new Date(),
): CalendarState {
  const current = state.entries.find((entry) => entry.id === id)
  if (!current) return state
  if (!current.seriesId) return updateEntry(state, id, draft, now)

  const clean = normalizeDraft(draft)
  const timestamp = now.toISOString()

  return {
    ...state,
    entries: state.entries.map((entry) => {
      if (entry.seriesId !== current.seriesId) return entry
      const updated: Entry = {
        ...entry,
        title: clean.title,
        updatedAt: timestamp,
      }
      if (clean.time) {
        updated.time = clean.time
      } else {
        delete updated.time
      }
      if (clean.note) {
        updated.note = clean.note
      } else {
        delete updated.note
      }
      return updated
    }),
  }
}

/**
 * Удаляет всю серию записи (SPEC 3.12). Одиночная запись и неизвестный id —
 * как в removeEntry; цвета дней и другие записи не трогаются.
 */
export function removeEntrySeries(state: CalendarState, id: string): CalendarState {
  const current = state.entries.find((entry) => entry.id === id)
  if (!current) return state
  if (!current.seriesId) return removeEntry(state, id)

  return {
    ...state,
    entries: state.entries.filter((entry) => entry.seriesId !== current.seriesId),
  }
}

/** Удаляет запись. Неизвестный идентификатор — состояние без изменений. */
export function removeEntry(state: CalendarState, id: string): CalendarState {
  if (!state.entries.some((entry) => entry.id === id)) return state
  return {
    ...state,
    entries: state.entries.filter((entry) => entry.id !== id),
  }
}

/** Возвращает удалённую запись в конец списка; дубликат не создаётся. */
export function restoreEntry(state: CalendarState, entry: Entry): CalendarState {
  if (state.entries.some((current) => current.id === entry.id)) return state
  return { ...state, entries: [...state.entries, entry] }
}

/** Ставит или снимает отметку «сделано». Неизвестный id — без изменений. */
export function toggleDone(
  state: CalendarState,
  id: string,
  now: Date = new Date(),
): CalendarState {
  const current = state.entries.find((entry) => entry.id === id)
  if (!current) return state

  const updated: Entry = {
    ...current,
    done: !current.done,
    updatedAt: now.toISOString(),
  }

  return {
    ...state,
    entries: state.entries.map((entry) => (entry.id === id ? updated : entry)),
  }
}

/**
 * Красит день из палитры (SPEC 3.7). Цвет относится ко дню целиком,
 * поэтому хранится отдельно от записей: дата → идентификатор цвета.
 */
export function setDayColor(
  state: CalendarState,
  date: string,
  colorId: string,
): CalendarState {
  if (!isValidISODate(date)) {
    throw new Error('Дата дня должна быть в формате ГГГГ-ММ-ДД')
  }
  if (!findDayColor(colorId)) {
    throw new Error('Такого цвета нет в палитре')
  }

  return {
    ...state,
    dayColors: { ...state.dayColors, [date]: colorId },
  }
}

/** Снимает цвет дня. У дня без цвета состояние возвращается без изменений. */
export function clearDayColor(state: CalendarState, date: string): CalendarState {
  if (!(date in state.dayColors)) return state

  const dayColors = { ...state.dayColors }
  delete dayColors[date]
  return { ...state, dayColors }
}

/**
 * Закрепляет частое название (SPEC 3.10): оно будет всегда первым в подсказках.
 * Повторное закрепление и пустое название состояние не меняют.
 */
export function pinTitle(state: CalendarState, title: string): CalendarState {
  const clean = title.trim()
  if (clean.length === 0) {
    throw new Error('Название для закрепления не может быть пустым')
  }

  const pinned = state.pinnedTitles ?? []
  if (pinned.includes(clean)) return state

  return { ...state, pinnedTitles: [...pinned, clean] }
}

/**
 * Снимает закрепление названия. Если закреплённых не осталось,
 * необязательное поле убирается из состояния.
 */
export function unpinTitle(state: CalendarState, title: string): CalendarState {
  const clean = title.trim()
  const pinned = state.pinnedTitles ?? []
  if (!pinned.includes(clean)) return state

  const rest = pinned.filter((item) => item !== clean)
  const next: CalendarState = { ...state }
  if (rest.length > 0) {
    next.pinnedTitles = rest
  } else {
    delete next.pinnedTitles
  }
  return next
}

