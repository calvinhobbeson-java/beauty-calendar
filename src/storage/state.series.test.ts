import { describe, expect, it } from 'vitest'
import type { CalendarState, Entry } from './store'
import { SCHEMA_VERSION } from './store'
import { addEntry } from './state'

const now = new Date('2026-12-15T08:00:00.000Z')

function emptyState(): CalendarState {
  return { version: SCHEMA_VERSION, entries: [], dayColors: {} }
}

describe('генерация серии при создании записи (SPEC 3.11)', () => {
  it('создаёт записи на все даты серии с общим seriesId', () => {
    const state = addEntry(
      emptyState(),
      {
        date: '2026-12-15',
        title: 'Маникюр',
        time: '14:30',
        note: 'к Оле',
        repeat: { every: 3, unit: 'weeks', until: '2027-03-31' },
      },
      now,
    )

    expect(state.entries.map((entry) => entry.date)).toEqual([
      '2026-12-15',
      '2027-01-05',
      '2027-01-26',
      '2027-02-16',
      '2027-03-09',
      '2027-03-30',
    ])

    const seriesIds = new Set(state.entries.map((entry) => entry.seriesId))
    expect(seriesIds.size).toBe(1)
    expect([...seriesIds][0]).toBeTruthy()

    const ids = new Set(state.entries.map((entry) => entry.id))
    expect(ids.size).toBe(state.entries.length)

    for (const entry of state.entries) {
      expect(entry.title).toBe('Маникюр')
      expect(entry.time).toBe('14:30')
      expect(entry.note).toBe('к Оле')
      expect(entry.done).toBe(false)
      expect(entry.createdAt).toBe(now.toISOString())
      expect(entry.updatedAt).toBe(now.toISOString())
    }
  })

  it('серия из одной даты получает seriesId', () => {
    const state = addEntry(
      emptyState(),
      {
        date: '2026-12-15',
        title: 'Брови',
        repeat: { every: 2, unit: 'weeks', until: '2026-12-15' },
      },
      now,
    )

    expect(state.entries).toHaveLength(1)
    expect(state.entries[0].date).toBe('2026-12-15')
    expect(state.entries[0].seriesId).toBeTruthy()
    expect('time' in state.entries[0]).toBe(false)
    expect('note' in state.entries[0]).toBe(false)
  })

  it('без повтора запись остаётся одиночной, без seriesId', () => {
    const state = addEntry(emptyState(), { date: '2026-12-15', title: 'Брови' }, now)

    expect(state.entries).toHaveLength(1)
    expect('seriesId' in state.entries[0]).toBe(false)
  })

  it('две разные серии получают разные seriesId', () => {
    const first = addEntry(
      emptyState(),
      {
        date: '2026-12-15',
        title: 'Маникюр',
        repeat: { every: 1, unit: 'weeks', until: '2026-12-29' },
      },
      now,
    )
    const second = addEntry(
      first,
      {
        date: '2026-12-16',
        title: 'Брови',
        repeat: { every: 1, unit: 'weeks', until: '2026-12-30' },
      },
      now,
    )

    const firstSeries = second.entries
      .filter((entry) => entry.title === 'Маникюр')
      .map((entry) => entry.seriesId)
    const secondSeries = second.entries
      .filter((entry) => entry.title === 'Брови')
      .map((entry) => entry.seriesId)

    expect(new Set(firstSeries).size).toBe(1)
    expect(new Set(secondSeries).size).toBe(1)
    expect(firstSeries[0]).not.toBe(secondSeries[0])
  })

  it('не трогает существующие записи и цвета дней, не меняет вход', () => {
    const existing: Entry = {
      id: 'old-1',
      date: '2026-12-01',
      title: 'Уход',
      done: true,
      createdAt: '2026-12-01T09:00:00.000Z',
      updatedAt: '2026-12-01T09:00:00.000Z',
    }
    const before: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [existing],
      dayColors: { '2026-12-15': 'rose' },
    }

    const after = addEntry(
      before,
      {
        date: '2026-12-15',
        title: 'Маникюр',
        repeat: { every: 2, unit: 'days', until: '2026-12-19' },
      },
      now,
    )

    expect(before.entries).toEqual([existing])
    expect(before.dayColors).toEqual({ '2026-12-15': 'rose' })
    expect(after.entries[0]).toEqual(existing)
    expect(after.entries.slice(1).map((entry) => entry.date)).toEqual([
      '2026-12-15',
      '2026-12-17',
      '2026-12-19',
    ])
    expect(after.dayColors).toEqual({ '2026-12-15': 'rose' })
  })

  it('некорректный повтор отклоняется и не добавляет ни одной записи', () => {
    const before: CalendarState = {
      ...emptyState(),
      entries: [
        {
          id: 'old-1',
          date: '2026-12-01',
          title: 'Уход',
          done: false,
          createdAt: '2026-12-01T09:00:00.000Z',
          updatedAt: '2026-12-01T09:00:00.000Z',
        },
      ],
    }

    expect(() =>
      addEntry(
        before,
        {
          date: '2026-12-15',
          title: 'Маникюр',
          repeat: { every: 1, unit: 'weeks', until: '2026-12-01' },
        },
        now,
      ),
    ).toThrow(/раньше/i)
    expect(before.entries).toHaveLength(1)
  })
})
