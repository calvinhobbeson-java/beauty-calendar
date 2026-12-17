import { describe, expect, it } from 'vitest'
import type { CalendarState, Entry } from './store'
import { SCHEMA_VERSION } from './store'
import {
  addEntry,
  removeEntrySeries,
  seriesSize,
  updateEntrySeries,
} from './state'

const now = new Date('2026-12-20T10:00:00.000Z')

function makeEntry(overrides: Partial<Entry> & Pick<Entry, 'id' | 'date'>): Entry {
  return {
    title: 'Маникюр',
    time: '14:30',
    note: 'к Оле',
    done: false,
    createdAt: '2026-12-15T08:00:00.000Z',
    updatedAt: '2026-12-15T08:00:00.000Z',
    ...overrides,
  }
}

function seriesState(): CalendarState {
  return {
    version: SCHEMA_VERSION,
    dayColors: { '2026-12-15': 'rose' },
    entries: [
      makeEntry({ id: 's1', date: '2026-12-15', seriesId: 'series-a' }),
      makeEntry({ id: 's2', date: '2026-12-22', seriesId: 'series-a', done: true }),
      makeEntry({ id: 's3', date: '2026-12-29', seriesId: 'series-a' }),
      makeEntry({ id: 'other', date: '2026-12-16', seriesId: 'series-b', title: 'Брови' }),
      makeEntry({
        id: 'single',
        date: '2026-12-17',
        title: 'Массаж',
        time: undefined,
        note: undefined,
      }),
    ],
  }
}

describe('seriesSize — размер серии (SPEC 3.12)', () => {
  it('считает записи с общим seriesId', () => {
    expect(seriesSize(seriesState(), 'series-a')).toBe(3)
    expect(seriesSize(seriesState(), 'series-b')).toBe(1)
  })

  it('без seriesId или с неизвестным id возвращает 0', () => {
    expect(seriesSize(seriesState(), undefined)).toBe(0)
    expect(seriesSize(seriesState(), 'нет-такой')).toBe(0)
  })

  it('на пустом календаре — 0', () => {
    const empty: CalendarState = { version: SCHEMA_VERSION, entries: [], dayColors: {} }
    expect(seriesSize(empty, 'series-a')).toBe(0)
  })
})

describe('updateEntrySeries — правка всей серии (SPEC 3.12)', () => {
  it('меняет название, время и заметку у всех записей серии, сохраняя их даты и id', () => {
    const before = seriesState()
    const after = updateEntrySeries(
      before,
      's2',
      { date: '2026-12-22', title: 'Маникюр + гель', time: '16:00', note: 'новый мастер' },
      now,
    )

    const series = after.entries.filter((entry) => entry.seriesId === 'series-a')
    expect(series.map((entry) => entry.id)).toEqual(['s1', 's2', 's3'])
    expect(series.map((entry) => entry.date)).toEqual([
      '2026-12-15',
      '2026-12-22',
      '2026-12-29',
    ])
    for (const entry of series) {
      expect(entry.title).toBe('Маникюр + гель')
      expect(entry.time).toBe('16:00')
      expect(entry.note).toBe('новый мастер')
      expect(entry.createdAt).toBe('2026-12-15T08:00:00.000Z')
      expect(entry.updatedAt).toBe(now.toISOString())
      expect(entry.seriesId).toBe('series-a')
    }
    // Отметка «сделано» у отдельной даты сохраняется.
    expect(series.find((entry) => entry.id === 's2')?.done).toBe(true)
    expect(series.find((entry) => entry.id === 's1')?.done).toBe(false)
  })

  it('не трогает другие серии, одиночные записи и цвета дней, не меняет вход', () => {
    const before = seriesState()
    const snapshot = JSON.parse(JSON.stringify(before))
    const after = updateEntrySeries(
      before,
      's1',
      { date: '2026-12-15', title: 'Новое имя' },
      now,
    )

    expect(before).toEqual(snapshot)
    expect(after.entries.find((entry) => entry.id === 'other')).toEqual(
      snapshot.entries[3],
    )
    expect(after.entries.find((entry) => entry.id === 'single')).toEqual(
      snapshot.entries[4],
    )
    expect(after.dayColors).toEqual({ '2026-12-15': 'rose' })
  })

  it('очистка времени и заметки убирает их у всех записей серии', () => {
    const after = updateEntrySeries(
      seriesState(),
      's1',
      { date: '2026-12-15', title: 'Маникюр' },
      now,
    )

    for (const entry of after.entries.filter((item) => item.seriesId === 'series-a')) {
      expect('time' in entry).toBe(false)
      expect('note' in entry).toBe(false)
    }
  })

  it('пустое название отклоняется и не меняет записи', () => {
    const before = seriesState()
    expect(() =>
      updateEntrySeries(before, 's1', { date: '2026-12-15', title: '   ' }, now),
    ).toThrow(/название/i)
    expect(before).toEqual(seriesState())
  })

  it('запись без серии меняется только сама', () => {
    const after = updateEntrySeries(
      seriesState(),
      'single',
      { date: '2026-12-17', title: 'Массаж спины' },
      now,
    )

    expect(after.entries.find((entry) => entry.id === 'single')?.title).toBe(
      'Массаж спины',
    )
    expect(after.entries.find((entry) => entry.id === 's1')?.title).toBe('Маникюр')
  })

  it('неизвестный id возвращает то же состояние', () => {
    const before = seriesState()
    expect(
      updateEntrySeries(before, 'нет', { date: '2026-12-15', title: 'X' }, now),
    ).toBe(before)
  })

  it('работает с настоящей серией из addEntry', () => {
    const created = addEntry(
      { version: SCHEMA_VERSION, entries: [], dayColors: {} },
      {
        date: '2026-12-15',
        title: 'Маникюр',
        repeat: { every: 1, unit: 'weeks', until: '2026-12-29' },
      },
      now,
    )
    const target = created.entries[1]
    const after = updateEntrySeries(
      created,
      target.id,
      { date: target.date, title: 'Маникюр с покрытием' },
      new Date('2026-12-16T10:00:00.000Z'),
    )

    expect(after.entries).toHaveLength(3)
    expect(after.entries.every((entry) => entry.title === 'Маникюр с покрытием')).toBe(
      true,
    )
  })
})

describe('removeEntrySeries — удаление всей серии (SPEC 3.12)', () => {
  it('удаляет все записи серии, оставляя другие записи и цвета дней', () => {
    const before = seriesState()
    const snapshot = JSON.parse(JSON.stringify(before))
    const after = removeEntrySeries(before, 's2')

    expect(before).toEqual(snapshot)
    expect(after.entries.map((entry) => entry.id)).toEqual(['other', 'single'])
    expect(after.entries.some((entry) => entry.seriesId === 'series-a')).toBe(false)
    expect(after.dayColors).toEqual({ '2026-12-15': 'rose' })
  })

  it('запись без серии удаляет только себя', () => {
    const after = removeEntrySeries(seriesState(), 'single')
    expect(after.entries.map((entry) => entry.id)).toEqual(['s1', 's2', 's3', 'other'])
  })

  it('неизвестный id возвращает то же состояние', () => {
    const before = seriesState()
    expect(removeEntrySeries(before, 'нет')).toBe(before)
  })
})
