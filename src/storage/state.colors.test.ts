import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION, type CalendarState } from './store'
import { clearDayColor, setDayColor } from './state'

function base(): CalendarState {
  return {
    version: SCHEMA_VERSION,
    entries: [
      {
        id: 'seed-1',
        date: '2026-12-03',
        title: 'Маникюр',
        done: false,
        createdAt: '2026-12-01T09:00:00.000Z',
        updatedAt: '2026-12-01T09:00:00.000Z',
      },
    ],
    dayColors: { '2026-12-05': 'mint' },
  }
}

describe('цвет дня в состоянии (SPEC 3.7)', () => {
  it('ставит выбранный цвет дню', () => {
    const next = setDayColor(base(), '2026-12-03', 'lavender')

    expect(next.dayColors['2026-12-03']).toBe('lavender')
  })

  it('сохраняет остальные цвета, записи и версию схемы', () => {
    const next = setDayColor(base(), '2026-12-03', 'lavender')

    expect(next.dayColors['2026-12-05']).toBe('mint')
    expect(next.entries).toHaveLength(1)
    expect(next.entries[0]?.title).toBe('Маникюр')
    expect(next.version).toBe(SCHEMA_VERSION)
  })

  it('заменяет цвет того же дня без дубликатов', () => {
    const once = setDayColor(base(), '2026-12-03', 'lavender')
    const twice = setDayColor(once, '2026-12-03', 'rose')

    expect(twice.dayColors['2026-12-03']).toBe('rose')
    expect(Object.keys(twice.dayColors)).toHaveLength(2)
  })

  it('не меняет исходное состояние', () => {
    const state = base()
    setDayColor(state, '2026-12-03', 'lavender')

    expect(state.dayColors['2026-12-03']).toBeUndefined()
    expect(Object.keys(state.dayColors)).toHaveLength(1)
  })

  it('не принимает цвет вне палитры', () => {
    expect(() => setDayColor(base(), '2026-12-03', 'neon')).toThrow()
  })

  it('не принимает неверную дату', () => {
    expect(() => setDayColor(base(), '2026-02-30', 'rose')).toThrow()
    expect(() => setDayColor(base(), '16.12.2026', 'rose')).toThrow()
  })

  it('снимает цвет дня целиком', () => {
    const next = clearDayColor(base(), '2026-12-05')

    expect('2026-12-05' in next.dayColors).toBe(false)
    expect(next.dayColors).toEqual({})
  })

  it('при снятии не трогает записи, другие цвета и версию', () => {
    const state: CalendarState = {
      ...base(),
      dayColors: { '2026-12-05': 'mint', '2026-12-06': 'sage' },
    }
    const next = clearDayColor(state, '2026-12-05')

    expect(next.dayColors['2026-12-06']).toBe('sage')
    expect(next.entries).toEqual(state.entries)
    expect(next.version).toBe(SCHEMA_VERSION)
  })

  it('снятие цвета у дня без цвета ничего не меняет', () => {
    const state = base()

    expect(clearDayColor(state, '2026-12-31')).toBe(state)
  })
})
