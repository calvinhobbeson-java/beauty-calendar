// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { buildBackup, serializeBackup } from '../storage/backup'
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  type CalendarState,
  type Entry,
} from '../storage/store'
import { formatDayTitle, todayISO } from '../lib/date'
import { monthFromISO } from '../lib/month'

const today = todayISO()

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Дата в текущем открытом месяце, отличная от сегодняшней. */
function otherDateInCurrentMonth(): string {
  const reference = monthFromISO(today)
  const day = today === `${reference.year}-${pad(reference.month)}-01` ? 2 : 1
  return `${reference.year}-${pad(reference.month)}-${pad(day)}`
}

function makeEntry(overrides: Partial<Entry> & Pick<Entry, 'id' | 'date' | 'title'>): Entry {
  return {
    done: false,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    ...overrides,
  }
}

function backupFile(state: CalendarState, name = 'backup.json'): File {
  const text = serializeBackup(
    buildBackup(state, new Date('2026-12-17T10:20:30.000Z')),
  )
  return new File([text], name, { type: 'application/json' })
}

function fileInput(): HTMLInputElement {
  return screen.getByLabelText('Файл резервной копии') as HTMLInputElement
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(cleanup)

describe('восстановление из файла в приложении (SPEC 3.13)', () => {
  it('после подтверждения заменяет все данные календаря данными копии', async () => {
    const user = userEvent.setup()
    const otherDate = otherDateInCurrentMonth()
    const current: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [makeEntry({ id: 'old', date: today, title: 'Старая процедура' })],
      dayColors: { [today]: 'rose' },
      pinnedTitles: ['Старая процедура'],
    }
    const fromBackup: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [
        makeEntry({
          id: 'new-1',
          date: today,
          time: '14:30',
          title: 'Маникюр',
          note: 'к Оле',
        }),
        makeEntry({
          id: 'new-2',
          date: otherDate,
          title: 'Брови',
          done: true,
        }),
      ],
      dayColors: { [today]: 'lavender' },
      pinnedTitles: ['Маникюр'],
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current))
    render(<App />)

    expect(screen.getByRole('button', { name: /Старая процедура/ })).toBeTruthy()

    await user.upload(fileInput(), backupFile(fromBackup))

    expect(await screen.findByText('Заменить текущие данные?')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Старая процедура/ })).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '')).toEqual(
      current,
    )

    await user.click(screen.getByRole('button', { name: 'Восстановить' }))

    expect(screen.queryByRole('button', { name: /Старая процедура/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Маникюр/ })).toBeTruthy()
    expect(screen.getByText('к Оле')).toBeTruthy()
    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? ''),
    ).toEqual(fromBackup)
    expect(screen.getByRole('status').textContent).toBe(
      'Календарь восстановлен из копии.',
    )

    await user.click(screen.getByRole('button', { name: /Месяц/ }))
    const cell = within(screen.getByRole('grid')).getByLabelText(
      new RegExp(`^${formatDayTitle(today)}, цвет «Лаванда», есть записи`),
    )
    expect(cell.classList.contains('is-colored')).toBe(true)
    const otherCell = within(screen.getByRole('grid')).getByLabelText(
      new RegExp(`^${formatDayTitle(otherDate)}, есть записи`),
    )
    expect(otherCell.querySelector('.month-day-dot')).toBeTruthy()
  })

  it('битый файл показывает ошибку и не трогает текущие данные', async () => {
    const user = userEvent.setup()
    const current: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [makeEntry({ id: 'old', date: today, title: 'Маникюр' })],
      dayColors: { [today]: 'rose' },
    }
    const raw = JSON.stringify(current)
    window.localStorage.setItem(STORAGE_KEY, raw)
    render(<App />)

    await user.upload(fileInput(), new File(['{битый json'], 'broken.json'))

    expect((await screen.findByRole('alert')).textContent).toMatch(
      /прочитать файл/i,
    )
    expect(screen.queryByText('Заменить текущие данные?')).toBeNull()
    expect(screen.getByRole('button', { name: /Маникюр/ })).toBeTruthy()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(raw)
  })

  it('чужой файл показывает ошибку и не трогает текущие данные', async () => {
    const user = userEvent.setup()
    const current: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [makeEntry({ id: 'old', date: today, title: 'Маникюр' })],
      dayColors: {},
    }
    const raw = JSON.stringify(current)
    window.localStorage.setItem(STORAGE_KEY, raw)
    render(<App />)

    await user.upload(
      fileInput(),
      new File(
        [
          JSON.stringify({
            app: 'other-app',
            version: 1,
            exportedAt: '2026-12-17T10:20:30.000Z',
            entries: [],
            dayColors: {},
          }),
        ],
        'foreign.json',
      ),
    )

    expect((await screen.findByRole('alert')).textContent).toMatch(
      /не файл резервной копии/i,
    )
    expect(screen.queryByText('Заменить текущие данные?')).toBeNull()
    expect(screen.getByRole('button', { name: /Маникюр/ })).toBeTruthy()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(raw)
  })

  it('«Отмена» в предупреждении оставляет текущие данные без изменений', async () => {
    const user = userEvent.setup()
    const current: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [makeEntry({ id: 'old', date: today, title: 'Старая процедура' })],
      dayColors: {},
    }
    const fromBackup: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [makeEntry({ id: 'new', date: today, title: 'Маникюр' })],
      dayColors: {},
    }
    const raw = JSON.stringify(current)
    window.localStorage.setItem(STORAGE_KEY, raw)
    render(<App />)

    await user.upload(fileInput(), backupFile(fromBackup))
    await screen.findByText('Заменить текущие данные?')
    await user.click(screen.getByRole('button', { name: 'Отмена' }))

    expect(screen.getByRole('button', { name: /Старая процедура/ })).toBeTruthy()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(raw)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('показывает предупреждение о повреждённых сохранённых данных и убирает его после восстановления', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(STORAGE_KEY, '{повреждённые данные')
    const fromBackup: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [makeEntry({ id: 'new', date: today, title: 'Маникюр' })],
      dayColors: {},
    }
    render(<App />)

    expect(screen.getByRole('alert').textContent).toMatch(
      /Данные повреждены/i,
    )
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(
      '{повреждённые данные',
    )

    await user.upload(fileInput(), backupFile(fromBackup))
    await user.click(
      await screen.findByRole('button', { name: 'Восстановить' }),
    )

    expect(screen.queryByText(/Данные повреждены/i)).toBeNull()
    expect(screen.getByRole('button', { name: /Маникюр/ })).toBeTruthy()
    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? ''),
    ).toEqual(fromBackup)
  })
})
