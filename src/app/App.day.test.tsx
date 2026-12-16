// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { SCHEMA_VERSION, STORAGE_KEY, type Entry } from '../storage/store'
import { formatDayTitle, todayISO } from '../lib/date'
import {
  formatMonthTitle,
  monthFromISO,
  shiftMonth,
  type MonthRef,
} from '../lib/month'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(cleanup)

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function dateIn(month: MonthRef, day: number): string {
  return `${month.year}-${pad(month.month)}-${pad(day)}`
}

/** Дата в текущем открытом месяце, отличная от сегодняшней. */
function otherDateInCurrentMonth(): string {
  const today = todayISO()
  const { year, month } = monthFromISO(today)
  const day = today === `${year}-${pad(month)}-01` ? 2 : 1
  return `${year}-${pad(month)}-${pad(day)}`
}

function seedEntry(date: string, overrides: Partial<Entry> = {}): Entry {
  return {
    id: 'seed-1',
    date,
    title: 'Маникюр',
    done: false,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    ...overrides,
  }
}

function seedState(entries: Entry[]) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: SCHEMA_VERSION, entries, dayColors: {} }),
  )
}

function storedEntries(): Entry[] {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw ? (JSON.parse(raw).entries as Entry[]) : []
}

/** Клетка дня в сетке месяца. */
function dayCell(date: string): Element {
  return within(screen.getByRole('grid')).getByLabelText(
    new RegExp(`^${formatDayTitle(date)}`),
  )
}

async function openMonth(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Месяц/ }))
}

function monthTitle(): string | null {
  return screen.getByRole('heading', { level: 1 }).textContent
}

describe('экран дня из месяца (SPEC 3.9)', () => {
  it('тап по числу открывает список процедур этого дня', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    seedState([seedEntry(date)])
    render(<App />)

    await openMonth(user)
    await user.click(dayCell(date))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { level: 2 }).textContent).toBe(
      formatDayTitle(date),
    )
    expect(within(dialog).getByText('Маникюр')).toBeTruthy()
  })

  it('показывает записи выбранной даты, а не сегодняшние', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    seedState([seedEntry(date), seedEntry(todayISO(), { id: 'today', title: 'Массаж' })])
    render(<App />)

    await openMonth(user)
    await user.click(dayCell(date))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Маникюр')).toBeTruthy()
    expect(within(dialog).queryByText('Массаж')).toBeNull()
  })

  it('добавляет процедуру на выбранную дату и показывает её в месяце', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    render(<App />)

    await openMonth(user)
    await user.click(dayCell(date))
    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Новая процедура',
    )
    expect(screen.getByText(formatDayTitle(date))).toBeTruthy()

    await user.type(screen.getByLabelText('Название'), 'Педикюр')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Педикюр')).toBeTruthy()

    const stored = storedEntries()
    expect(stored).toHaveLength(1)
    expect(stored[0].date).toBe(date)

    await user.click(screen.getByRole('button', { name: 'Готово' }))
    expect(dayCell(date).getAttribute('aria-label')).toContain('есть записи')
  })

  it('правит процедуру прямо на экране дня', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    seedState([seedEntry(date)])
    render(<App />)

    await openMonth(user)
    await user.click(dayCell(date))
    await user.click(within(screen.getByRole('dialog')).getByText('Маникюр'))

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Изменить процедуру',
    )
    const title = screen.getByLabelText('Название') as HTMLInputElement
    expect(title.value).toBe('Маникюр')

    await user.clear(title)
    await user.type(title, 'Маникюр + гель')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(
      within(screen.getByRole('dialog')).getByText('Маникюр + гель'),
    ).toBeTruthy()
    expect(storedEntries()[0].title).toBe('Маникюр + гель')
  })

  it('удаляет процедуру со экрана дня, и месяц перестаёт её считать', async () => {
    const user = userEvent.setup()
    const date = otherDateInCurrentMonth()
    seedState([seedEntry(date)])
    render(<App />)

    await openMonth(user)
    await user.click(dayCell(date))
    await user.click(within(screen.getByRole('dialog')).getByText('Маникюр'))
    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(/ничего не запланировано/i)).toBeTruthy()
    expect(screen.getByText('Удалено: Маникюр')).toBeTruthy()
    expect(storedEntries()).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Готово' }))
    expect(dayCell(date).getAttribute('aria-label')).not.toContain('есть записи')
  })

  it('возвращает в месяц одной кнопкой, сохраняя открытый месяц', async () => {
    const user = userEvent.setup()
    render(<App />)

    await openMonth(user)
    const next = shiftMonth(monthFromISO(todayISO()), 1)
    const title = formatMonthTitle(next)
    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }))
    expect(monthTitle()).toBe(title)

    await user.click(dayCell(dateIn(next, 15)))
    expect(screen.getByRole('dialog')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Готово' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(monthTitle()).toBe(title)
  })
})
