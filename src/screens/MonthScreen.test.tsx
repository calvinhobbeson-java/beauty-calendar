// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MonthScreen } from './MonthScreen'

afterEach(cleanup)

const december = { year: 2026, month: 12 }

describe('экран «Месяц» (SPEC 3.6)', () => {
  it('показывает, какой месяц открыт', () => {
    render(<MonthScreen today="2026-12-16" month={december} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Декабрь 2026',
    )
  })

  it('показывает дни недели в календарном порядке', () => {
    render(<MonthScreen today="2026-12-16" month={december} />)
    const headers = screen.getAllByRole('columnheader')
    expect(headers.map((header) => header.textContent)).toEqual([
      'Пн',
      'Вт',
      'Ср',
      'Чт',
      'Пт',
      'Сб',
      'Вс',
    ])
  })

  it('показывает все дни месяца', () => {
    render(<MonthScreen today="2026-12-16" month={december} />)
    const cells = screen.getAllByRole('gridcell')
    expect(cells).toHaveLength(31)
    expect(cells[0]?.textContent).toBe('1')
    expect(cells[30]?.textContent).toBe('31')
  })

  it('ставит первое число в правильную колонку недели', () => {
    render(<MonthScreen today="2026-12-16" month={december} />)
    const rows = screen.getAllByRole('row')
    // Первая строка — дни недели; во второй строке перед 1 декабря пустая клетка.
    const firstWeek = rows[1]?.querySelectorAll('.month-day')
    expect(firstWeek).toHaveLength(7)
    expect(firstWeek?.[0]?.classList.contains('is-empty')).toBe(true)
    expect(firstWeek?.[1]?.textContent).toBe('1')
  })

  it('отдельно отмечает сегодняшний день', () => {
    render(<MonthScreen today="2026-12-16" month={december} />)
    const todayCell = screen.getByLabelText('Среда, 16 декабря')
    expect(todayCell.getAttribute('aria-current')).toBe('date')
    expect(todayCell.classList.contains('is-today')).toBe(true)

    const otherCell = screen.getByLabelText('Вторник, 15 декабря')
    expect(otherCell.getAttribute('aria-current')).toBeNull()
  })

  it('не отмечает сегодняшний день в другом месяце', () => {
    render(<MonthScreen today="2026-12-16" month={{ year: 2027, month: 1 }} />)
    expect(screen.queryByLabelText('Среда, 16 декабря')).toBeNull()
    expect(
      screen.getAllByRole('gridcell').some((cell) => cell.classList.contains('is-today')),
    ).toBe(false)
  })

  it('листает месяц назад и вперёд', async () => {
    const user = userEvent.setup()
    const onPrevMonth = vi.fn()
    const onNextMonth = vi.fn()
    render(
      <MonthScreen
        today="2026-12-16"
        month={december}
        onPrevMonth={onPrevMonth}
        onNextMonth={onNextMonth}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Предыдущий месяц' }))
    expect(onPrevMonth).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }))
    expect(onNextMonth).toHaveBeenCalledTimes(1)
  })

  it('показывает стрелки только когда есть обработчики', () => {
    render(<MonthScreen today="2026-12-16" month={december} />)
    expect(screen.queryByRole('button', { name: 'Предыдущий месяц' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Следующий месяц' })).toBeNull()
  })
})
