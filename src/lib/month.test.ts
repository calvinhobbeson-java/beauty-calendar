import { describe, expect, it } from 'vitest'
import {
  buildMonthWeeks,
  formatMonthTitle,
  monthFromISO,
  shiftMonth,
  WEEKDAYS_SHORT,
  type MonthRef,
} from './month'

describe('месяц календаря (SPEC 3.6)', () => {
  it('достаёт год и месяц из локальной даты', () => {
    expect(monthFromISO('2026-12-16')).toEqual({ year: 2026, month: 12 })
    expect(monthFromISO('2027-01-01')).toEqual({ year: 2027, month: 1 })
  })

  it('листает месяцы через границу года', () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({
      year: 2027,
      month: 1,
    })
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({
      year: 2025,
      month: 12,
    })
    expect(shiftMonth({ year: 2026, month: 12 }, -13)).toEqual({
      year: 2025,
      month: 11,
    })
    expect(shiftMonth({ year: 2026, month: 5 }, 20)).toEqual({
      year: 2028,
      month: 1,
    })
  })

  it('подписывает открытый месяц словами', () => {
    expect(formatMonthTitle({ year: 2026, month: 12 })).toBe('Декабрь 2026')
    expect(formatMonthTitle({ year: 2027, month: 1 })).toBe('Январь 2027')
    expect(formatMonthTitle({ year: 2028, month: 2 })).toBe('Февраль 2028')
  })

  it('перечисляет дни недели начиная с понедельника', () => {
    expect(WEEKDAYS_SHORT).toEqual(['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'])
  })

  it('строит декабрь 2026: первое число во вторник, 31 день', () => {
    const weeks = buildMonthWeeks({ year: 2026, month: 12 })

    expect(weeks[0]).toHaveLength(7)
    // 1 декабря 2026 — вторник: одна пустая клетка перед ним.
    expect(weeks[0][0]).toBeNull()
    expect(weeks[0][1]?.date).toBe('2026-12-01')
    expect(weeks[0][1]?.day).toBe(1)

    const days = weeks.flat().filter((cell) => cell !== null)
    expect(days).toHaveLength(31)
    expect(days[0]?.date).toBe('2026-12-01')
    expect(days[30]?.date).toBe('2026-12-31')
  })

  it('строит февраль 2026: первое число в воскресенье', () => {
    const weeks = buildMonthWeeks({ year: 2026, month: 2 })

    expect(weeks[0].slice(0, 6).every((cell) => cell === null)).toBe(true)
    expect(weeks[0][6]?.date).toBe('2026-02-01')

    const days = weeks.flat().filter((cell) => cell !== null)
    expect(days).toHaveLength(28)
  })

  it('учитывает високосный февраль', () => {
    const days = buildMonthWeeks({ year: 2024, month: 2 })
      .flat()
      .filter((cell) => cell !== null)
    expect(days).toHaveLength(29)
  })

  it('не выводит даты соседних месяцев — только пустые клетки', () => {
    const weeks = buildMonthWeeks({ year: 2026, month: 12 })
    const days = weeks.flat().filter((cell) => cell !== null)
    expect(days.every((cell) => cell.date.startsWith('2026-12-'))).toBe(true)
    expect(days.map((cell) => cell.day)).toEqual(
      Array.from({ length: 31 }, (_, index) => index + 1),
    )
  })

  it('каждая неделя — ровно семь клеток', () => {
    for (const month of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
      const weeks = buildMonthWeeks({ year: 2026, month })
      expect(weeks.every((week) => week.length === 7)).toBe(true)
    }
  })

  it('отмечает сегодняшний день, даже если записей нет', () => {
    const weeks = buildMonthWeeks({ year: 2026, month: 12 }, '2026-12-16')
    const today = weeks.flat().filter((cell) => cell?.isToday)
    expect(today).toHaveLength(1)
    expect(today[0]?.date).toBe('2026-12-16')
  })

  it('не отмечает сегодняшний день, если открыт другой месяц', () => {
    const weeks = buildMonthWeeks({ year: 2027, month: 1 }, '2026-12-16')
    expect(weeks.flat().some((cell) => cell?.isToday)).toBe(false)
  })

  it('без даты «сегодня» не отмечает ничего', () => {
    const weeks = buildMonthWeeks({ year: 2026, month: 12 })
    expect(weeks.flat().some((cell) => cell?.isToday)).toBe(false)
  })

  it('не мутирует переданный месяц', () => {
    const month: MonthRef = { year: 2026, month: 12 }
    shiftMonth(month, 1)
    expect(month).toEqual({ year: 2026, month: 12 })
  })
})
