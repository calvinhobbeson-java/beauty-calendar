import { describe, expect, it } from 'vitest'
import type { CalendarState } from './store'
import { SCHEMA_VERSION } from './store'
import { addEntry, updateEntry } from './state'

const now = new Date('2026-12-15T08:00:00.000Z')

function emptyState(): CalendarState {
  return { version: SCHEMA_VERSION, entries: [], dayColors: {} }
}

const existing = {
  id: 'e1',
  date: '2026-12-15',
  time: '14:30',
  title: 'Маникюр',
  note: 'к Оле',
  done: true,
  seriesId: 'series-1',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

describe('добавление записи', () => {
  it('создаёт запись с идентификатором и отметками времени', () => {
    const state = addEntry(
      emptyState(),
      { date: '2026-12-15', title: 'Маникюр' },
      now,
    )

    expect(state.entries).toHaveLength(1)
    const [entry] = state.entries
    expect(entry.id).toBeTruthy()
    expect(entry.date).toBe('2026-12-15')
    expect(entry.title).toBe('Маникюр')
    expect(entry.done).toBe(false)
    expect(entry.createdAt).toBe(now.toISOString())
    expect(entry.updatedAt).toBe(now.toISOString())
  })

  it('обрезает пробелы и не хранит пустые время и заметку', () => {
    const state = addEntry(
      emptyState(),
      { date: '2026-12-15', title: '  Брови  ', time: '', note: '   ' },
      now,
    )

    const [entry] = state.entries
    expect(entry.title).toBe('Брови')
    expect(entry.time).toBeUndefined()
    expect(entry.note).toBeUndefined()
  })

  it('сохраняет время и заметку, если они заполнены', () => {
    const state = addEntry(
      emptyState(),
      { date: '2026-12-15', title: 'Массаж', time: '09:00', note: 'зал на Литейном' },
      now,
    )

    const [entry] = state.entries
    expect(entry.time).toBe('09:00')
    expect(entry.note).toBe('зал на Литейном')
  })

  it('не мутирует исходное состояние', () => {
    const before = emptyState()
    addEntry(before, { date: '2026-12-15', title: 'Маникюр' }, now)
    expect(before.entries).toEqual([])
  })

  it('отказывается создавать запись без названия', () => {
    expect(() =>
      addEntry(emptyState(), { date: '2026-12-15', title: '   ' }, now),
    ).toThrow(/назван/i)
  })

  it('отказывается создавать запись с неверным временем', () => {
    expect(() =>
      addEntry(
        emptyState(),
        { date: '2026-12-15', title: 'Маникюр', time: '25:00' },
        now,
      ),
    ).toThrow(/время/i)
  })

  it('не портит цвета дней при добавлении', () => {
    const withColor: CalendarState = {
      ...emptyState(),
      dayColors: { '2026-12-15': 'rose' },
    }
    const state = addEntry(withColor, { date: '2026-12-15', title: 'Брови' }, now)
    expect(state.dayColors).toEqual({ '2026-12-15': 'rose' })
  })
})

describe('изменение записи', () => {
  it('меняет название, время и заметку, сохраняя создание и серию', () => {
    const state: CalendarState = { ...emptyState(), entries: [existing] }
    const next = updateEntry(
      state,
      'e1',
      {
        date: '2026-12-16',
        title: 'Маникюр + покрытие',
        time: '16:00',
        note: '  перенос  ',
      },
      now,
    )

    const [entry] = next.entries
    expect(entry.id).toBe('e1')
    expect(entry.title).toBe('Маникюр + покрытие')
    expect(entry.time).toBe('16:00')
    expect(entry.note).toBe('перенос')
    expect(entry.date).toBe('2026-12-16')
    expect(entry.done).toBe(true)
    expect(entry.seriesId).toBe('series-1')
    expect(entry.createdAt).toBe(existing.createdAt)
    expect(entry.updatedAt).toBe(now.toISOString())
  })

  it('убирает заметку и время, если их очистили', () => {
    const state: CalendarState = { ...emptyState(), entries: [existing] }
    const next = updateEntry(state, 'e1', { date: existing.date, title: 'Маникюр' }, now)
    const [entry] = next.entries
    expect(entry.note).toBeUndefined()
    expect(entry.time).toBeUndefined()
  })

  it('не трогает остальные записи', () => {
    const other = { ...existing, id: 'e2', title: 'Брови', seriesId: undefined }
    const state: CalendarState = { ...emptyState(), entries: [existing, other] }
    const next = updateEntry(state, 'e1', { date: existing.date, title: 'Ногти' }, now)
    expect(next.entries[1]).toEqual(other)
  })

  it('при неизвестном идентификаторе возвращает состояние без изменений', () => {
    const state: CalendarState = { ...emptyState(), entries: [existing] }
    expect(updateEntry(state, 'нет-такой', { date: existing.date, title: 'X' }, now)).toEqual(
      state,
    )
  })
})
