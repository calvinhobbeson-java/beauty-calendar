// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { STORAGE_KEY, type Entry } from '../storage/store'
import { todayISO } from '../lib/date'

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

function openSeriesEntry(user: ReturnType<typeof userEvent.setup>) {
  return user.click(screen.getByRole('button', { name: /Маникюр/ }))
}

describe('правка и удаление серии в приложении (SPEC 3.12)', () => {
  it('«Всю серию» при правке меняет все даты, сохраняя расписание и seriesId', async () => {
    const user = userEvent.setup()
    render(<App />)
    const today = await createWeeklySeries(user)
    const before = storedEntries()
    const expectedDates = [0, 7, 14, 21, 28, 35].map((days) => addDays(today, days))

    await openSeriesEntry(user)
    await user.click(screen.getByRole('radio', { name: 'Всю серию' }))
    await user.clear(screen.getByLabelText('Название'))
    await user.type(screen.getByLabelText('Название'), 'Маникюр + гель')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    const after = storedEntries()
    expect(after).toHaveLength(6)
    expect(after.map((entry) => entry.date)).toEqual(expectedDates)
    expect(after.map((entry) => entry.id)).toEqual(before.map((entry) => entry.id))
    expect(new Set(after.map((entry) => entry.seriesId)).size).toBe(1)
    expect(after.every((entry) => entry.title === 'Маникюр + гель')).toBe(true)
    expect(screen.getAllByRole('button', { name: /Маникюр \+ гель/ })).toHaveLength(1)
  })

  it('«Только эту дату» при правке меняет одну запись, остальные не трогает', async () => {
    const user = userEvent.setup()
    render(<App />)
    const today = await createWeeklySeries(user)

    await openSeriesEntry(user)
    await user.clear(screen.getByLabelText('Название'))
    await user.type(screen.getByLabelText('Название'), 'Только сегодня')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    const after = storedEntries()
    expect(after).toHaveLength(6)
    expect(after.find((entry) => entry.date === today)?.title).toBe('Только сегодня')
    expect(
      after.filter((entry) => entry.date !== today).every((entry) => entry.title === 'Маникюр'),
    ).toBe(true)
  })

  it('удаление «только эту дату» убирает одну запись, остальные даты серии на месте', async () => {
    const user = userEvent.setup()
    render(<App />)
    const today = await createWeeklySeries(user)

    await openSeriesEntry(user)
    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    const after = storedEntries()
    expect(after).toHaveLength(5)
    expect(after.some((entry) => entry.date === today)).toBe(false)
    expect(screen.getByText('Удалено: Маникюр')).toBeTruthy()
  })

  it('удаление всей серии очищает все даты, а «Вернуть» восстанавливает их', async () => {
    const user = userEvent.setup()
    render(<App />)
    const today = await createWeeklySeries(user)
    const before = storedEntries()
    const expectedDates = [0, 7, 14, 21, 28, 35].map((days) => addDays(today, days))

    await openSeriesEntry(user)
    await user.click(screen.getByRole('radio', { name: 'Всю серию' }))
    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))
    expect(screen.getByText(/удалить всю серию «Маникюр»/i)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    expect(storedEntries()).toHaveLength(0)
    expect(screen.getByText(/Удалено: Маникюр/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Маникюр/ })).toBeNull()

    // В месяце не осталось точек серии ни в текущем, ни в следующем месяце.
    await user.click(screen.getByRole('button', { name: /Месяц/ }))
    expect(
      screen.getAllByRole('gridcell').filter((cell) => cell.querySelector('.month-day-dot')),
    ).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }))
    expect(
      screen.getAllByRole('gridcell').filter((cell) => cell.querySelector('.month-day-dot')),
    ).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Вернуть' }))

    const restored = storedEntries()
    expect(restored).toHaveLength(6)
    expect(restored.map((entry) => entry.date)).toEqual(expectedDates)
    expect(restored.map((entry) => entry.id)).toEqual(before.map((entry) => entry.id))
  })
})
