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

async function addEntry(title: string) {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))
  await user.type(screen.getByLabelText('Название'), title)
  await user.click(screen.getByRole('button', { name: 'Сохранить' }))
  return user
}

describe('удаление и возврат в приложении (SPEC 3.3)', () => {
  it('удаляет запись после подтверждения и возвращает по «Вернуть»', async () => {
    render(<App />)
    const user = await addEntry('Маникюр')

    expect(screen.getByRole('button', { name: /Маникюр/ })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /Маникюр/ }))
    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    expect(screen.queryByRole('button', { name: /Маникюр/ })).toBeNull()
    expect(screen.getByText('Удалено: Маникюр')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Вернуть' }))

    expect(screen.getByRole('button', { name: /Маникюр/ })).toBeTruthy()
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain('Маникюр')
  })

  it('после удаления запись пропадает и из хранилища', async () => {
    render(<App />)
    const user = await addEntry('Брови')

    await user.click(screen.getByRole('button', { name: /Брови/ }))
    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    expect(window.localStorage.getItem(STORAGE_KEY)).not.toContain('Брови')
  })
})
