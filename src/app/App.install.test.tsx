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

describe('инструкция по установке в приложении (SPEC 3.15)', () => {
  it('открывается с экрана «Сегодня» и закрывается без изменения данных', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Как установить' }))

    const sheet = screen.getByRole('dialog')
    expect(sheet.textContent).toContain('Поделиться')
    expect(sheet.textContent).toContain('Установить приложение')

    await user.click(within(sheet).getByRole('button', { name: 'Закрыть' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Как установить' })).toBeTruthy()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
