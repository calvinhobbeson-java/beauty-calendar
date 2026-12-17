import { describe, expect, it } from 'vitest'
import type { CalendarState } from './store'
import { SCHEMA_VERSION } from './store'
import { addEntry } from './state'

const now = new Date('2026-12-15T08:00:00.000Z')

function emptyState(): CalendarState {
  return { version: SCHEMA_VERSION, entries: [], dayColors: {} }
}

describe('повтор при создании записи (SPEC 3.11)', () => {
  it('отклоняет повтор с датой окончания раньше первой', () => {
    const before = emptyState()
    expect(() =>
      addEntry(
        before,
        {
          date: '2026-12-15',
          title: 'Маникюр',
          repeat: { every: 3, unit: 'weeks', until: '2026-12-01' },
        },
        now,
      ),
    ).toThrow(/раньше/i)
    expect(before.entries).toEqual([])
  })

  it('отклоняет повтор с неверным шагом или пустой датой окончания', () => {
    expect(() =>
      addEntry(
        emptyState(),
        {
          date: '2026-12-15',
          title: 'Маникюр',
          repeat: { every: 0, unit: 'days', until: '2027-01-01' },
        },
        now,
      ),
    ).toThrow(/шаг/i)

    expect(() =>
      addEntry(
        emptyState(),
        {
          date: '2026-12-15',
          title: 'Маникюр',
          repeat: { every: 2, unit: 'weeks', until: '' },
        },
        now,
      ),
    ).toThrow(/окончания/i)
  })

  it('принимает корректный повтор и не портит остальные данные', () => {
    const withColor: CalendarState = {
      ...emptyState(),
      dayColors: { '2026-12-15': 'rose' },
    }
    const state = addEntry(
      withColor,
      {
        date: '2026-12-15',
        title: 'Маникюр',
        repeat: { every: 3, unit: 'weeks', until: '2027-03-31' },
      },
      now,
    )

    expect(state.entries.length).toBeGreaterThanOrEqual(1)
    expect(state.entries[0].date).toBe('2026-12-15')
    expect(state.entries[0].title).toBe('Маникюр')
    expect(state.dayColors).toEqual({ '2026-12-15': 'rose' })
  })
})
