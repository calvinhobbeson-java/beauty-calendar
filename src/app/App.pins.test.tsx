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

interface StoredState {
  entries: { title: string }[]
  pinnedTitles?: string[]
}

function stored(): StoredState {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw ? (JSON.parse(raw) as StoredState) : { entries: [] }
}

function suggestionNames(): string[] {
  const list = screen.getByRole('list', { name: 'Подсказки названий' })
  return within(list)
    .getAllByRole('button')
    .map((button) => button.textContent ?? '')
}

describe('закреплённые частые названия в приложении (SPEC 3.10)', () => {
  it('закрепление сохраняется в localStorage и переживает перезапуск', async () => {
    render(<App />)
    const user = userEvent.setup()

    await addEntry(user, 'Брови')
    await addEntry(user, 'Маникюр')

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Частые названия' }))
    await user.click(screen.getByRole('button', { name: 'Закрепить «Маникюр»' }))
    await user.click(screen.getByRole('button', { name: 'Отмена' }))

    expect(stored().pinnedTitles).toEqual(['Маникюр'])
    expect(stored().entries).toHaveLength(2)
  })

  it('после перезапуска закреплённое название стоит первым при вводе другой буквы', async () => {
    render(<App />)
    const user = userEvent.setup()

    await addEntry(user, 'Брови')
    await addEntry(user, 'Маникюр')
    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Частые названия' }))
    await user.click(screen.getByRole('button', { name: 'Закрепить «Маникюр»' }))
    await user.click(screen.getByRole('button', { name: 'Отмена' }))

    cleanup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.type(screen.getByLabelText('Название'), 'бр')

    expect(suggestionNames()).toEqual(['Маникюр', 'Брови'])
  })

  it('снятие закрепления убирает название с верха подсказок и сохраняется', async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        entries: [
          {
            id: 'e1',
            date: '2026-12-15',
            title: 'Маникюр',
            done: false,
            createdAt: '2026-12-01T10:00:00.000Z',
            updatedAt: '2026-12-01T10:00:00.000Z',
          },
          {
            id: 'e2',
            date: '2026-12-16',
            title: 'Брови',
            done: false,
            createdAt: '2026-12-01T10:00:00.000Z',
            updatedAt: '2026-12-01T10:00:00.000Z',
          },
        ],
        dayColors: {},
        pinnedTitles: ['Маникюр'],
      }),
    )
    render(<App />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Частые названия' }))
    await user.click(screen.getByRole('button', { name: 'Открепить «Маникюр»' }))
    await user.click(screen.getByRole('button', { name: 'Отмена' }))

    expect(stored().pinnedTitles ?? []).toEqual([])

    cleanup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.type(screen.getByLabelText('Название'), 'бр')

    expect(suggestionNames()).toEqual(['Брови'])
  })

  it('закрепление не меняет записи и не создаёт дубликатов', async () => {
    render(<App />)
    const user = userEvent.setup()

    await addEntry(user, 'Маникюр')
    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Частые названия' }))
    await user.click(screen.getByRole('button', { name: 'Закрепить «Маникюр»' }))
    await user.click(screen.getByRole('button', { name: 'Открепить «Маникюр»' }))
    await user.click(screen.getByRole('button', { name: 'Закрепить «Маникюр»' }))
    await user.click(screen.getByRole('button', { name: 'Отмена' }))

    expect(stored().entries.map((entry) => entry.title)).toEqual(['Маникюр'])
    expect(stored().pinnedTitles).toEqual(['Маникюр'])
  })
})
