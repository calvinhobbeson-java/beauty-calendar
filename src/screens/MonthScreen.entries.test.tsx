// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MonthScreen } from './MonthScreen'
import type { Entry } from '../storage/store'

afterEach(cleanup)

const december = { year: 2026, month: 12 }

function entry(date: string, title = 'Маникюр'): Entry {
  return {
    id: `id-${date}-${title}`,
    date,
    title,
    done: false,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  }
}

function dotOf(label: string): Element | null {
  return screen.getByLabelText(new RegExp(`^${label}`)).querySelector('.month-day-dot')
}

describe('дни с записями в сетке месяца (SPEC 3.8)', () => {
  it('ставит точку под числом дня с записями', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2026-12-03'), entry('2026-12-20', 'Брови')]}
      />,
    )

    expect(dotOf('Четверг, 3 декабря')).toBeTruthy()
    expect(dotOf('Воскресенье, 20 декабря')).toBeTruthy()
  })

  it('не ставит точку у дня без записей', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2026-12-03')]}
      />,
    )

    expect(dotOf('Вторник, 15 декабря')).toBeNull()
    expect(dotOf('Среда, 16 декабря')).toBeNull()
  })

  it('ставит одну точку, даже если в день несколько записей', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2026-12-03', 'Маникюр'), entry('2026-12-03', 'Брови')]}
      />,
    )

    const dots = screen
      .getByLabelText('Четверг, 3 декабря, есть записи')
      .querySelectorAll('.month-day-dot')
    expect(dots).toHaveLength(1)
  })

  it('точка есть и у сегодняшнего дня, и у обычного', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2026-12-16'), entry('2026-12-03')]}
      />,
    )

    const todayCell = screen.getByLabelText('Среда, 16 декабря, есть записи')
    expect(todayCell.classList.contains('is-today')).toBe(true)
    expect(todayCell.querySelector('.month-day-dot')).toBeTruthy()
    expect(dotOf('Четверг, 3 декабря')).toBeTruthy()
  })

  it('точка не мешает чтению с экрана: день с записями подписан словами', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2026-12-03')]}
      />,
    )

    const cell = screen.getByLabelText('Четверг, 3 декабря, есть записи')
    const dot = cell.querySelector('.month-day-dot')
    expect(dot?.getAttribute('aria-hidden')).toBe('true')
  })

  it('без записей точек нет', () => {
    render(<MonthScreen today="2026-12-16" month={december} />)

    expect(screen.getAllByRole('gridcell').some((cell) => cell.querySelector('.month-day-dot'))).toBe(false)
  })

  it('записи другого месяца не отмечают декабрь', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2027-01-03'), entry('2026-11-30')]}
      />,
    )

    expect(screen.getAllByRole('gridcell').some((cell) => cell.querySelector('.month-day-dot'))).toBe(false)
  })
})
