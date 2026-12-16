// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MonthScreen } from './MonthScreen'
import type { Entry } from '../storage/store'

afterEach(cleanup)

const december = { year: 2026, month: 12 }

/** Как jsdom показывает HEX-заливку: #D8CDEB → rgb(216, 205, 235). */
const LAVENDER_RGB = 'rgb(216, 205, 235)'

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

describe('цвет дня в сетке месяца (SPEC 3.7)', () => {
  it('заливает день выбранным цветом', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        dayColors={{ '2026-12-03': 'lavender' }}
      />,
    )

    const cell = screen.getByLabelText('Четверг, 3 декабря, цвет «Лаванда»')
    expect(cell.classList.contains('is-colored')).toBe(true)
    expect((cell as HTMLElement).style.background).toBe(LAVENDER_RGB)
  })

  it('называет цвет словами для чтения с экрана', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        dayColors={{ '2026-12-03': 'rose' }}
      />,
    )

    expect(
      screen.getByLabelText('Четверг, 3 декабря, цвет «Пудровая роза»'),
    ).toBeTruthy()
  })

  it('не заливает дни без цвета', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        dayColors={{ '2026-12-03': 'lavender' }}
      />,
    )

    const plain = screen.getByLabelText('Вторник, 15 декабря')
    expect(plain.classList.contains('is-colored')).toBe(false)
    expect((plain as HTMLElement).style.background).toBe('')
  })

  it('заливка заменяет точку у дня с записями', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2026-12-03')]}
        dayColors={{ '2026-12-03': 'lavender' }}
      />,
    )

    const cell = screen.getByLabelText(
      'Четверг, 3 декабря, цвет «Лаванда», есть записи',
    )
    expect(cell.querySelector('.month-day-dot')).toBeNull()
  })

  it('снятие цвета возвращает точку у дня с записями', () => {
    const { rerender } = render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2026-12-03')]}
        dayColors={{ '2026-12-03': 'lavender' }}
      />,
    )

    rerender(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2026-12-03')]}
        dayColors={{}}
      />,
    )

    const cell = screen.getByLabelText('Четверг, 3 декабря, есть записи')
    expect(cell.classList.contains('is-colored')).toBe(false)
    expect(cell.querySelector('.month-day-dot')).toBeTruthy()
  })

  it('сохраняет отметку «сегодня» у залитого дня', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        dayColors={{ '2026-12-16': 'lavender' }}
      />,
    )

    const cell = screen.getByLabelText('Среда, 16 декабря, цвет «Лаванда»')
    expect(cell.getAttribute('aria-current')).toBe('date')
    expect(cell.classList.contains('is-today')).toBe(true)
    expect(cell.classList.contains('is-colored')).toBe(true)
  })

  it('неизвестный цвет из старых данных не ломает сетку', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        entries={[entry('2026-12-03')]}
        dayColors={{ '2026-12-03': 'neon' }}
      />,
    )

    const cell = screen.getByLabelText('Четверг, 3 декабря, есть записи')
    expect(cell.classList.contains('is-colored')).toBe(false)
    expect(cell.querySelector('.month-day-dot')).toBeTruthy()
  })

  it('цвет другого месяца не заливает декабрь', () => {
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        dayColors={{ '2027-01-03': 'lavender' }}
      />,
    )

    expect(
      screen.getAllByRole('gridcell').some((cell) => cell.classList.contains('is-colored')),
    ).toBe(false)
  })

  it('тап по числу сообщает, какой день открыть', async () => {
    const user = userEvent.setup()
    const onOpenDay = vi.fn()
    render(
      <MonthScreen today="2026-12-16" month={december} onOpenDay={onOpenDay} />,
    )

    await user.click(screen.getByLabelText('Четверг, 3 декабря'))

    expect(onOpenDay).toHaveBeenCalledTimes(1)
    expect(onOpenDay).toHaveBeenCalledWith('2026-12-03')
  })

  it('день открывается и с клавиатуры', () => {
    const onOpenDay = vi.fn()
    render(
      <MonthScreen today="2026-12-16" month={december} onOpenDay={onOpenDay} />,
    )

    const cell = screen.getByLabelText('Четверг, 3 декабря')
    fireEvent.keyDown(cell, { key: 'Enter' })

    expect(onOpenDay).toHaveBeenCalledWith('2026-12-03')
  })

  it('без обработчика дни не притворяются нажимаемыми', () => {
    render(<MonthScreen today="2026-12-16" month={december} />)

    const cell = screen.getByLabelText('Четверг, 3 декабря')
    expect(cell.classList.contains('is-tappable')).toBe(false)
    expect(cell.getAttribute('tabindex')).toBeNull()
  })
})
