import { describe, expect, it } from 'vitest'
import {
  SCHEMA_VERSION,
  parseState,
  serializeState,
  type CalendarState,
  type Entry,
} from './store'

const manicure: Entry = {
  id: 'e1',
  date: '2026-12-15',
  title: 'Маникюр',
  done: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

describe('закреплённые названия в хранилище (SPEC 3.10)', () => {
  it('сохранение и чтение возвращают закреплённые названия', () => {
    const saved: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [manicure],
      dayColors: { '2026-12-15': 'rose' },
      pinnedTitles: ['Маникюр', 'Брови'],
    }
    const { state, warning } = parseState(serializeState(saved))

    expect(warning).toBeNull()
    expect(state).toEqual(saved)
  })

  it('старые данные без поля закреплённых читаются без предупреждения', () => {
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      entries: [manicure],
      dayColors: { '2026-12-15': 'rose' },
    })
    const { state, warning } = parseState(raw)

    expect(warning).toBeNull()
    expect(state.entries).toEqual([manicure])
    expect(state.dayColors).toEqual({ '2026-12-15': 'rose' })
    expect(state.pinnedTitles ?? []).toEqual([])
  })

  it('пустой список закреплённых не пишется в состояние', () => {
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      entries: [],
      dayColors: {},
      pinnedTitles: [],
    })
    const { state, warning } = parseState(raw)

    expect(warning).toBeNull()
    expect('pinnedTitles' in state).toBe(false)
  })

  it('отбрасывает закреплённые названия неверной формы с предупреждением', () => {
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      entries: [],
      dayColors: {},
      pinnedTitles: ['Маникюр', 42, '', '   ', null, { title: 'Брови' }],
    })
    const { state, warning } = parseState(raw)

    expect(state.pinnedTitles).toEqual(['Маникюр'])
    expect(warning).toMatch(/закрепл/i)
  })

  it('убирает пробелы по краям и повторы', () => {
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      entries: [],
      dayColors: {},
      pinnedTitles: [' Маникюр ', 'Маникюр', 'Брови '],
    })
    const { state, warning } = parseState(raw)

    expect(warning).toBeNull()
    expect(state.pinnedTitles).toEqual(['Маникюр', 'Брови'])
  })

  it('вместо списка закреплённых строка или объект — предупреждение, данные целы', () => {
    const asString = parseState(
      JSON.stringify({
        version: SCHEMA_VERSION,
        entries: [manicure],
        dayColors: {},
        pinnedTitles: 'Маникюр',
      }),
    )
    const asObject = parseState(
      JSON.stringify({
        version: SCHEMA_VERSION,
        entries: [manicure],
        dayColors: {},
        pinnedTitles: { '2026-12-15': 'Маникюр' },
      }),
    )

    for (const { state, warning } of [asString, asObject]) {
      expect(warning).toMatch(/закрепл/i)
      expect(state.entries).toEqual([manicure])
      expect(state.pinnedTitles ?? []).toEqual([])
    }
  })
})
