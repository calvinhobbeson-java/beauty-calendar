// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { STORAGE_KEY, type Entry } from '../storage/store'
import { formatDayTitle, todayISO } from '../lib/date'
import { monthFromISO, shiftMonth } from '../lib/month'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(cleanup)

function storedEntries(): Entry[] {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw ? JSON.parse(raw).entries : []
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

function monthKey(isoDate: string): string {
  return isoDate.slice(0, 7)
}

/** Создаёт через форму серию «каждую неделю» на 5 недель вперёд (6 дат). */
async function createWeeklySeries(user: ReturnType<typeof userEvent.setup>) {
  const today = todayISO()
  await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
  await user.type(screen.getByLabelText('Название'), 'Маникюр')
  await user.click(screen.getByLabelText('Повторять'))
  fireEvent.change(screen.getByLabelText('Единица повтора'), {
    target: { value: 'weeks' },
  })
  fireEvent.change(screen.getByLabelText('Повторять до'), {
    target: { value: addDays(today, 35) },
  })
  await user.click(screen.getByRole('button', { name: 'Сохранить' }))
  return today
}

describe('серия повторов в приложении (SPEC 3.11)', () => {
  it('создаёт записи серии с общим seriesId и сохраняет их в хранилище', async () => {
    const user = userEvent.setup()
    render(<App />)

    const today = await createWeeklySeries(user)

    const entries = storedEntries()
    const expected = [0, 7, 14, 21, 28, 35].map((days) => addDays(today, days))
    expect(entries.map((entry) => entry.date)).toEqual(expected)
    expect(new Set(entries.map((entry) => entry.seriesId)).size).toBe(1)
    expect(entries[0].seriesId).toBeTruthy()
    expect(entries.every((entry) => entry.title === 'Маникюр')).toBe(true)

    // На сегодняшнем экране — только одна запись из серии.
    expect(screen.getAllByRole('button', { name: /Маникюр/ })).toHaveLength(1)
  })

  it('в месяце видны точки у всех дат серии, включая следующий месяц', async () => {
    const user = userEvent.setup()
    render(<App />)

    const today = await createWeeklySeries(user)
    const current = monthFromISO(today)
    const next = shiftMonth(current, 1)
    const dates = [0, 7, 14, 21, 28, 35].map((days) => addDays(today, days))
    const inCurrent = dates.filter((date) => monthKey(date) === monthKey(today))
    const inNext = dates.filter((date) => monthKey(date) !== monthKey(today))

    expect(inNext.length).toBeGreaterThan(0)
    expect(inNext.every((date) => monthKey(date) === `${next.year}-${pad(next.month)}`)).toBe(
      true,
    )

    await user.click(screen.getByRole('button', { name: /Месяц/ }))

    for (const date of inCurrent) {
      const cell = screen.getByLabelText(`${formatDayTitle(date)}, есть записи`)
      expect(cell.querySelector('.month-day-dot')).toBeTruthy()
    }
    expect(
      screen.getAllByRole('gridcell').filter((cell) => cell.querySelector('.month-day-dot')),
    ).toHaveLength(inCurrent.length)

    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }))

    for (const date of inNext) {
      const cell = screen.getByLabelText(`${formatDayTitle(date)}, есть записи`)
      expect(cell.querySelector('.month-day-dot')).toBeTruthy()
    }
    expect(
      screen.getAllByRole('gridcell').filter((cell) => cell.querySelector('.month-day-dot')),
    ).toHaveLength(inNext.length)
  })

  it('день из серии открывается из месяца со своей процедурой', async () => {
    const user = userEvent.setup()
    render(<App />)

    const today = await createWeeklySeries(user)
    const nextDate = addDays(today, 35)

    await user.click(screen.getByRole('button', { name: /Месяц/ }))
    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }))
    await user.click(screen.getByLabelText(`${formatDayTitle(nextDate)}, есть записи`))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(formatDayTitle(nextDate))).toBeTruthy()
    expect(within(dialog).getByRole('button', { name: /Маникюр/ })).toBeTruthy()
  })
})
