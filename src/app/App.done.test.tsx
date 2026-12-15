// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { STORAGE_KEY } from '../storage/store'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(cleanup)

function storedEntries() {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw ? JSON.parse(raw).entries : []
}

describe('отметка «сделано» в приложении (SPEC 3.5)', () => {
  it('отметка сохраняется в хранилище и переживает перезапуск', async () => {
    const user = userEvent.setup()
    const first = render(<App />)

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
    await user.type(screen.getByLabelText('Название'), 'Маникюр')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    await user.click(screen.getByRole('button', { name: 'Отметить как сделанное' }))

    expect(storedEntries()[0].done).toBe(true)

    first.unmount()
    render(<App />)

    const button = screen.getByRole('button', { name: 'Сделано' })
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(document.querySelector('li.is-done')).toBeTruthy()
  })

  it('отметку можно снять, и это тоже сохраняется', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        entries: [
          {
            id: 'e1',
            date: new Date().toISOString().slice(0, 10),
            title: 'Брови',
            done: true,
            createdAt: '2026-12-01T10:00:00.000Z',
            updatedAt: '2026-12-01T10:00:00.000Z',
          },
        ],
        dayColors: {},
      }),
    )

    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Сделано' }))

    expect(storedEntries()[0].done).toBe(false)
    expect(screen.getByRole('button', { name: 'Отметить как сделанное' })).toBeTruthy()
  })
})
