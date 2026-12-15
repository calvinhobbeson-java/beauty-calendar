import { describe, expect, it } from 'vitest'
import type { Entry } from '../storage/store'
import { entriesForDay, sortByTime } from './dayEntries'

function entry(overrides: Partial<Entry> & Pick<Entry, 'id' | 'date' | 'title'>): Entry {
  return {
    done: false,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  }
}

describe('записи одного дня', () => {
  it('оставляет только выбранную дату и сохраняет порядок', () => {
    const entries = [
      entry({ id: 'a', date: '2026-12-15', title: 'Маникюр' }),
      entry({ id: 'b', date: '2026-12-16', title: 'Массаж' }),
      entry({ id: 'c', date: '2026-12-15', title: 'Брови' }),
    ]
    expect(entriesForDay(entries, '2026-12-15').map((item) => item.id)).toEqual([
      'a',
      'c',
    ])
  })

  it('возвращает пустой список, если в этот день ничего нет', () => {
    expect(entriesForDay([], '2026-12-15')).toEqual([])
  })

  it('не меняет исходный массив', () => {
    const entries = [entry({ id: 'a', date: '2026-12-15', title: 'Маникюр' })]
    const copy = [...entries]
    entriesForDay(entries, '2026-12-15')
    expect(entries).toEqual(copy)
  })
})

describe('порядок записей в дне', () => {
  it('сортирует по времени', () => {
    const entries = [
      entry({ id: 'late', date: '2026-12-15', title: 'Вечер', time: '18:00' }),
      entry({ id: 'early', date: '2026-12-15', title: 'Утро', time: '09:30' }),
    ]
    expect(sortByTime(entries).map((item) => item.id)).toEqual(['early', 'late'])
  })

  it('записи без времени идут в конце', () => {
    const entries = [
      entry({ id: 'none', date: '2026-12-15', title: 'Без времени' }),
      entry({ id: 'early', date: '2026-12-15', title: 'Утро', time: '09:30' }),
    ]
    expect(sortByTime(entries).map((item) => item.id)).toEqual(['early', 'none'])
  })

  it('при равном времени сохраняет порядок создания', () => {
    const entries = [
      entry({
        id: 'second',
        date: '2026-12-15',
        title: 'Вторая',
        time: '12:00',
        createdAt: '2026-12-01T11:00:00.000Z',
      }),
      entry({
        id: 'first',
        date: '2026-12-15',
        title: 'Первая',
        time: '12:00',
        createdAt: '2026-12-01T10:00:00.000Z',
      }),
    ]
    expect(sortByTime(entries).map((item) => item.id)).toEqual(['first', 'second'])
  })

  it('не меняет исходный массив', () => {
    const entries = [
      entry({ id: 'late', date: '2026-12-15', title: 'Вечер', time: '18:00' }),
      entry({ id: 'early', date: '2026-12-15', title: 'Утро', time: '09:30' }),
    ]
    const copy = [...entries]
    sortByTime(entries)
    expect(entries).toEqual(copy)
  })
})
