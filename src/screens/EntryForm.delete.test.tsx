// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Entry } from '../storage/store'
import { EntryForm } from './EntryForm'

afterEach(cleanup)

const existing: Entry = {
  id: 'e1',
  date: '2026-12-15',
  time: '14:30',
  title: 'Маникюр',
  note: 'к Оле',
  done: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

describe('удаление из формы (SPEC 3.3)', () => {
  it('в режиме создания кнопки удаления нет', () => {
    render(
      <EntryForm date="2026-12-15" onSave={vi.fn()} onCancel={vi.fn()} onDelete={vi.fn()} />,
    )
    expect(screen.queryByRole('button', { name: 'Удалить процедуру' })).toBeNull()
  })

  it('в режиме правки предлагает удалить процедуру', () => {
    render(
      <EntryForm
        date="2026-12-15"
        entry={existing}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        onDelete={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Удалить процедуру' })).toBeTruthy()
  })

  it('перед удалением спрашивает подтверждение', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        entry={existing}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        onDelete={onDelete}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))

    expect(screen.getByText(/удалить «Маникюр»/i)).toBeTruthy()
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('«Оставить» возвращает к редактированию и ничего не удаляет', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        entry={existing}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        onDelete={onDelete}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Оставить' }))

    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeTruthy()
  })

  it('подтверждение удаляет запись', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        entry={existing}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        onDelete={onDelete}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))
    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    expect(onDelete).toHaveBeenCalledWith(existing)
  })

  it('без обработчика удаления кнопки нет', () => {
    render(
      <EntryForm date="2026-12-15" entry={existing} onSave={vi.fn()} onCancel={vi.fn()} />,
    )
    expect(screen.queryByRole('button', { name: 'Удалить процедуру' })).toBeNull()
  })
})
