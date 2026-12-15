import { describe, expect, it } from 'vitest'
import type { CalendarState, Entry } from './store'
import { SCHEMA_VERSION } from './store'
import { toggleDone } from './state'

const later = new Date('2026-12-15T09:00:00.000Z')

const manicure: Entry = {
  id: 'e1',
  date: '2026-12-15',
  time: '14:30',
  title: 'Маникюр',
  note: 'к Оле',
  done: false,
  seriesId: 'series-1',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

const brows: Entry = {
  id: 'e2',
  date: '2026-12-15',
  title: 'Брови',
  done: true,
  createdAt: '2026-12-02T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
}

function stateWith(entries: Entry[]): CalendarState {
  return {
    version: SCHEMA_VERSION,
    entries,
    dayColors: { '2026-12-15': 'rose' },
  }
}

describe('отметка «сделано»', () => {
  it('ставит отметку и запоминает время изменения', () => {
    const next = toggleDone(stateWith([manicure]), 'e1', later)
    const [entry] = next.entries

    expect(entry.done).toBe(true)
    expect(entry.updatedAt).toBe(later.toISOString())
    expect(entry.createdAt).toBe(manicure.createdAt)
    expect(entry.id).toBe('e1')
    expect(entry.title).toBe('Маникюр')
    expect(entry.time).toBe('14:30')
    expect(entry.note).toBe('к Оле')
    expect(entry.seriesId).toBe('series-1')
  })

  it('снимает отметку повторным нажатием', () => {
    const marked = toggleDone(stateWith([manicure]), 'e1', later)
    const unmarked = toggleDone(marked, 'e1', later)
    expect(unmarked.entries[0].done).toBe(false)
  })

  it('не трогает другие записи', () => {
    const next = toggleDone(stateWith([manicure, brows]), 'e1', later)
    expect(next.entries[1]).toEqual(brows)
  })

  it('не трогает цвета дней', () => {
    const next = toggleDone(stateWith([manicure]), 'e1', later)
    expect(next.dayColors).toEqual({ '2026-12-15': 'rose' })
  })

  it('не мутирует исходное состояние', () => {
    const state = stateWith([manicure])
    toggleDone(state, 'e1', later)
    expect(state.entries[0].done).toBe(false)
  })

  it('при неизвестном идентификаторе возвращает состояние без изменений', () => {
    const state = stateWith([manicure])
    expect(toggleDone(state, 'нет-такой', later)).toEqual(state)
  })
})
