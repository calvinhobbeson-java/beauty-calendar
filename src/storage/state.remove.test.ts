import { describe, expect, it } from 'vitest'
import type { CalendarState, Entry } from './store'
import { SCHEMA_VERSION } from './store'
import { removeEntry, restoreEntry } from './state'

const manicure: Entry = {
  id: 'e1',
  date: '2026-12-15',
  time: '14:30',
  title: 'Маникюр',
  done: false,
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

describe('удаление записи', () => {
  it('убирает только выбранную запись', () => {
    const next = removeEntry(stateWith([manicure, brows]), 'e1')
    expect(next.entries).toEqual([brows])
  })

  it('не трогает цвета дней', () => {
    const next = removeEntry(stateWith([manicure]), 'e1')
    expect(next.dayColors).toEqual({ '2026-12-15': 'rose' })
  })

  it('не мутирует исходное состояние', () => {
    const state = stateWith([manicure, brows])
    removeEntry(state, 'e1')
    expect(state.entries).toHaveLength(2)
  })

  it('при неизвестном идентификаторе возвращает состояние без изменений', () => {
    const state = stateWith([manicure])
    expect(removeEntry(state, 'нет-такой')).toEqual(state)
  })
})

describe('возврат удалённой записи', () => {
  it('ставит запись обратно в список', () => {
    const next = restoreEntry(stateWith([brows]), manicure)
    expect(next.entries.map((entry) => entry.id)).toEqual(['e2', 'e1'])
  })

  it('не создаёт дубликат, если запись уже есть', () => {
    const state = stateWith([manicure, brows])
    const next = restoreEntry(state, manicure)
    expect(next.entries.filter((entry) => entry.id === 'e1')).toHaveLength(1)
  })

  it('не мутирует исходное состояние', () => {
    const state = stateWith([brows])
    restoreEntry(state, manicure)
    expect(state.entries).toHaveLength(1)
  })
})
