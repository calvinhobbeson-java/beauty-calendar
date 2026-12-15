import { describe, expect, it } from 'vitest'
import { formatDayTitle, todayISO } from './date'

describe('сегодняшняя дата', () => {
  it('берёт локальный день, а не UTC — утро не съезжает назад', () => {
    expect(todayISO(new Date(2026, 11, 15, 0, 10))).toBe('2026-12-15')
  })

  it('поздний вечер остаётся тем же днём', () => {
    expect(todayISO(new Date(2026, 11, 15, 23, 50))).toBe('2026-12-15')
  })

  it('дополняет месяц и день нулями', () => {
    expect(todayISO(new Date(2026, 0, 5, 12, 0))).toBe('2026-01-05')
  })
})

describe('заголовок дня', () => {
  it('пишет день недели и дату словами', () => {
    expect(formatDayTitle('2026-12-15')).toBe('Вторник, 15 декабря')
  })

  it('правильно склоняет январь и первый день', () => {
    expect(formatDayTitle('2026-01-01')).toBe('Четверг, 1 января')
  })
})
