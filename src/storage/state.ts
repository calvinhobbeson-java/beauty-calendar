import type { CalendarState, Entry } from './store'

/** То, что вводится в форме: без служебных полей записи. */
export interface EntryDraft {
  date: string
  title: string
  time?: string
  note?: string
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
  return normalized
}

/** Добавляет запись в конец списка. Возвращает новое состояние. */
export function addEntry(
  state: CalendarState,
  draft: EntryDraft,
  now: Date = new Date(),
): CalendarState {
  const clean = normalizeDraft(draft)
  const timestamp = now.toISOString()

  const entry: Entry = {
    id: createId(),
    date: clean.date,
    title: clean.title,
    done: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  if (clean.time) entry.time = clean.time
  if (clean.note) entry.note = clean.note

  return { ...state, entries: [...state.entries, entry] }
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
