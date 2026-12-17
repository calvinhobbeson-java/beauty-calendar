import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION, type CalendarState, type Entry } from './store'
import { pinTitle, unpinTitle } from './state'

const entry: Entry = {
  id: 'e1',
  date: '2026-12-15',
  title: 'Маникюр',
  done: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

function base(): CalendarState {
  return { version: SCHEMA_VERSION, entries: [entry], dayColors: { '2026-12-15': 'rose' } }
}

describe('закрепление частых названий (SPEC 3.10)', () => {
  it('закрепляет название и убирает лишние пробелы по краям', () => {
    const next = pinTitle(base(), '  Маникюр  ')

    expect(next.pinnedTitles).toEqual(['Маникюр'])
  })

  it('не закрепляет одно название дважды', () => {
    const state = pinTitle(base(), 'Маникюр')
    const twice = pinTitle(state, 'Маникюр')

    expect(twice.pinnedTitles).toEqual(['Маникюр'])
    expect(twice).toBe(state)
  })

  it('сохраняет порядок закрепления', () => {
    const state = pinTitle(pinTitle(base(), 'Маникюр'), 'Брови')

    expect(state.pinnedTitles).toEqual(['Маникюр', 'Брови'])
  })

  it('не трогает записи и цвета дней', () => {
    const state = base()
    const next = pinTitle(state, 'Маникюр')

    expect(next.entries).toEqual([entry])
    expect(next.dayColors).toEqual({ '2026-12-15': 'rose' })
  })

  it('не меняет исходное состояние', () => {
    const state = base()
    pinTitle(state, 'Маникюр')

    expect(state.pinnedTitles).toBeUndefined()
  })

  it('не закрепляет пустое название', () => {
    expect(() => pinTitle(base(), '   ')).toThrow(/назван/i)
  })

  it('снимает закрепление только у выбранного названия', () => {
    const state = pinTitle(pinTitle(base(), 'Маникюр'), 'Брови')
    const next = unpinTitle(state, 'Маникюр')

    expect(next.pinnedTitles).toEqual(['Брови'])
  })

  it('после снятия последнего закрепления поле исчезает', () => {
    const state = pinTitle(base(), 'Маникюр')
    const next = unpinTitle(state, 'Маникюр')

    expect(next).toEqual(base())
  })

  it('незакреплённое название не меняет состояние', () => {
    const state = pinTitle(base(), 'Маникюр')

    expect(unpinTitle(state, 'Брови')).toBe(state)
  })

  it('снятие закрепления не трогает записи и цвета дней', () => {
    const state = pinTitle(base(), 'Маникюр')
    const next = unpinTitle(state, 'Маникюр')

    expect(next.entries).toEqual([entry])
    expect(next.dayColors).toEqual({ '2026-12-15': 'rose' })
  })

  it('не меняет исходное состояние при снятии', () => {
    const state = pinTitle(base(), 'Маникюр')
    unpinTitle(state, 'Маникюр')

    expect(state.pinnedTitles).toEqual(['Маникюр'])
  })
})
