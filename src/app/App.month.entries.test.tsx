// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { SCHEMA_VERSION, STORAGE_KEY, type Entry } from '../storage/store'
import { formatDayTitle, todayISO } from '../lib/date'
import { monthFromISO, shiftMonth } from '../lib/month'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(cleanup)

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Дата в текущем открытом месяце, отличная от сегодняшней. */
function otherDateInCurrentMonth(): string {
  const today = todayISO()
  const { year, month } = monthFromISO(today)
  const day = today === `${year}-${pad(month)}-01` ? 2 : 1
  return `${year}-${pad(month)}-${pad(day)}`
}

function seedEntry(date: string): Entry {
  return {
    id: 'seed-1',
    date,
    title: 'Маникюр',
    done: false,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  }
}

function dotOf(label: string): Element | null {
  return screen.getByLabelText(label).querySelector('.month-day-dot')
}

describe('точка у дней с записями в приложении (SPEC 3.8)', () => {
  it('показывает точку у дня из сохранённых записей', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, entries: [seedEntry(date)], dayColors: {} }),
    )

    render(<App />)
    await user.click(screen.getByRole('button', { name: /Месяц/ }))

    const marked = screen
      .getAllByRole('gridcell')
      .filter((cell) => cell.querySelector('.month-day-dot'))
    expect(marked).toHaveLength(1)
    expect(marked[0]?.textContent).toBe(String(Number(date.slice(-2))))
  })

  it('точка появляется сразу после добавления записи, без перезагрузки', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Месяц/ }))
    expect(
      screen.getAllByRole('gridcell').some((cell) => cell.querySelector('.month-day-dot')),
    ).toBe(false)

    await user.click(screen.getByRole('button', { name: /Сегодня/ }))
    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.type(screen.getByLabelText('Название'), 'Маникюр')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    await user.click(screen.getByRole('button', { name: /Месяц/ }))

    const todayCell = screen.getByLabelText(`${formatDayTitle(todayISO())}, есть записи`)
    expect(todayCell.querySelector('.month-day-dot')).toBeTruthy()
  })

  it('точка исчезает после удаления единственной записи дня', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.type(screen.getByLabelText('Название'), 'Маникюр')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    await user.click(screen.getByRole('button', { name: /Маникюр/ }))
    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    await user.click(screen.getByRole('button', { name: /Месяц/ }))
    expect(dotOf(formatDayTitle(todayISO()))).toBeNull()
  })

  it('в другом месяце точек нет', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: SCHEMA_VERSION,
        entries: [seedEntry(otherDateInCurrentMonth())],
        dayColors: {},
      }),
    )

    render(<App />)
    await user.click(screen.getByRole('button', { name: /Месяц/ }))
    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }))

    const next = shiftMonth(monthFromISO(todayISO()), 1)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(String(next.year))
    expect(
      screen.getAllByRole('gridcell').some((cell) => cell.querySelector('.month-day-dot')),
    ).toBe(false)
  })
})
