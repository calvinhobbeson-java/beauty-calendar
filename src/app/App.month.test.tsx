// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { formatMonthTitle, monthFromISO, shiftMonth } from '../lib/month'
import { todayISO } from '../lib/date'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(cleanup)

describe('месяц в приложении (SPEC 3.6)', () => {
  it('открывается на текущем месяце', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Месяц/ }))

    const current = monthFromISO(todayISO())
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      formatMonthTitle(current),
    )
  })

  it('запоминает открытый месяц при переходе на «Сегодня» и обратно', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Месяц/ }))
    await user.click(screen.getByRole('button', { name: 'Предыдущий месяц' }))

    const previous = shiftMonth(monthFromISO(todayISO()), -1)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      formatMonthTitle(previous),
    )

    await user.click(screen.getByRole('button', { name: /Сегодня/ }))
    await user.click(screen.getByRole('button', { name: /Месяц/ }))

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      formatMonthTitle(previous),
    )
  })

  it('листает вперёд с декабря на январь', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Месяц/ }))
    // Возвращаемся к декабрю текущего года независимо от сегодняшней даты.
    const current = monthFromISO(todayISO())
    const toDecember = 12 - current.month
    for (let step = 0; step < Math.abs(toDecember); step += 1) {
      await user.click(
        screen.getByRole('button', {
          name: toDecember > 0 ? 'Следующий месяц' : 'Предыдущий месяц',
        }),
      )
    }

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      `Декабрь ${current.year}`,
    )

    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      `Январь ${current.year + 1}`,
    )
  })
})
