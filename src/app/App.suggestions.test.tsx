// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { STORAGE_KEY } from '../storage/store'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(cleanup)

async function addEntry(user: ReturnType<typeof userEvent.setup>, title: string) {
  await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
  await user.type(screen.getByLabelText('Название'), title)
  await user.click(screen.getByRole('button', { name: 'Сохранить' }))
}

function storedTitles(): string[] {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  const parsed = JSON.parse(raw) as { entries: { title: string }[] }
  return parsed.entries.map((entry) => entry.title)
}

describe('подсказки из истории в приложении (SPEC 3.10)', () => {
  it('подсказывает название из прошлых записей и подставляет его', async () => {
    render(<App />)
    const user = userEvent.setup()

    await addEntry(user, 'Маникюр')

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.type(screen.getByLabelText('Название'), 'ма')

    const list = screen.getByRole('list', { name: 'Подсказки названий' })
    await user.click(within(list).getByRole('button', { name: 'Маникюр' }))
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(storedTitles()).toEqual(['Маникюр', 'Маникюр'])
  })

  it('пока в календаре нет записей, подсказок нет', async () => {
    render(<App />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.type(screen.getByLabelText('Название'), 'ма')

    expect(screen.queryByRole('list', { name: 'Подсказки названий' })).toBeNull()
  })

  it('частое название стоит в подсказках выше редкого', async () => {
    render(<App />)
    const user = userEvent.setup()

    await addEntry(user, 'Массаж')
    await addEntry(user, 'Маникюр')
    await addEntry(user, 'Маникюр')

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.type(screen.getByLabelText('Название'), 'ма')

    const list = screen.getByRole('list', { name: 'Подсказки названий' })
    const buttons = within(list).getAllByRole('button')
    expect(buttons.map((button) => button.textContent)).toEqual(['Маникюр', 'Массаж'])
  })
})
