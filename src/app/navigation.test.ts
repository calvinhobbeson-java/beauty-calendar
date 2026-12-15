import { describe, expect, it } from 'vitest'
import { DEFAULT_SCREEN, SCREENS, isScreen } from './navigation'

describe('навигация по экранам', () => {
  it('по умолчанию открывает «Сегодня»', () => {
    expect(DEFAULT_SCREEN).toBe('today')
  })

  it('содержит ровно два экрана в согласованном порядке', () => {
    expect(SCREENS.map(({ id, label }) => ({ id, label }))).toEqual([
      { id: 'today', label: 'Сегодня' },
      { id: 'month', label: 'Месяц' },
    ])
  })

  it('у каждого экрана есть подпись и подсказка для доступности', () => {
    for (const screen of SCREENS) {
      expect(screen.label.length).toBeGreaterThan(0)
      expect(screen.hint.length).toBeGreaterThan(0)
    }
  })

  it('узнаёт только существующие экраны', () => {
    expect(isScreen('today')).toBe(true)
    expect(isScreen('month')).toBe(true)
    expect(isScreen('settings')).toBe(false)
    expect(isScreen('')).toBe(false)
  })
})
