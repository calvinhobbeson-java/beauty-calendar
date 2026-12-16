// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { SCHEMA_VERSION, STORAGE_KEY, type Entry } from '../storage/store'
import { formatDayTitle, todayISO } from '../lib/date'
import { monthFromISO } from '../lib/month'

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

function seedState(state: { entries?: Entry[]; dayColors?: Record<string, string> }) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: SCHEMA_VERSION,
      entries: state.entries ?? [],
      dayColors: state.dayColors ?? {},
    }),
  )
}

function storedDayColors(): Record<string, string> {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw ? (JSON.parse(raw).dayColors as Record<string, string>) : {}
}

/** Клетка дня в сетке месяца: у дня могут быть записи и цвет. */
function dayCell(date: string): Element {
  return within(screen.getByRole('grid')).getByLabelText(
    new RegExp(`^${formatDayTitle(date)}`),
  )
}

async function openMonth(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Месяц/ }))
}

describe('цвет дня из месяца в приложении (SPEC 3.7)', () => {
  it('красит день в два касания и сохраняет цвет', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    render(<App />)

    await openMonth(user)
    await user.click(dayCell(date))
    expect(screen.getByRole('dialog')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Лаванда' }))

    const cell = screen.getByLabelText(`${formatDayTitle(date)}, цвет «Лаванда»`)
    expect(cell.classList.contains('is-colored')).toBe(true)
    expect(storedDayColors()[date]).toBe('lavender')
  })

  it('заливка скрывает точку, а снятие цвета возвращает её', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    seedState({ entries: [seedEntry(date)] })
    render(<App />)

    await openMonth(user)
    expect(dayCell(date).querySelector('.month-day-dot')).toBeTruthy()

    await user.click(dayCell(date))
    await user.click(screen.getByRole('button', { name: 'Лаванда' }))
    expect(dayCell(date).querySelector('.month-day-dot')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Готово' }))

    await user.click(dayCell(date))
    await user.click(screen.getByRole('button', { name: 'Убрать цвет' }))
    await user.click(screen.getByRole('button', { name: 'Готово' }))

    const cell = screen.getByLabelText(`${formatDayTitle(date)}, есть записи`)
    expect(cell.classList.contains('is-colored')).toBe(false)
    expect(cell.querySelector('.month-day-dot')).toBeTruthy()
    expect(storedDayColors()[date]).toBeUndefined()
  })

  it('цвет остаётся после повторного открытия приложения', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    seedState({ dayColors: { [date]: 'rose' } })

    const first = render(<App />)
    await openMonth(user)
    expect(
      dayCell(date).classList.contains('is-colored'),
    ).toBe(true)
    first.unmount()

    render(<App />)
    await openMonth(user)

    expect(
      screen.getByLabelText(`${formatDayTitle(date)}, цвет «Пудровая роза»`),
    ).toBeTruthy()
  })

  it('открывает день уже с выбранным цветом', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    seedState({ dayColors: { [date]: 'sage' } })
    render(<App />)

    await openMonth(user)
    await user.click(dayCell(date))

    expect(
      screen.getByRole('button', { name: 'Шалфей' }).getAttribute('aria-pressed'),
    ).toBe('true')
  })

  it('шторка дня закрывается кнопкой «Готово»', async () => {
    const user = userEvent.setup()
    render(<App />)

    await openMonth(user)
    await user.click(dayCell(otherDateInCurrentMonth()))
    await user.click(screen.getByRole('button', { name: 'Готово' }))

    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
