// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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

describe('форма записи (SPEC 3.2, 3.3)', () => {
  it('в режиме создания показывает пустые поля и дату дня', async () => {
    render(<EntryForm date="2026-12-15" onSave={vi.fn()} onCancel={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Новая процедура' })).toBeTruthy()
    expect(screen.getByText('Вторник, 15 декабря')).toBeTruthy()
    expect((screen.getByLabelText('Название') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Время') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Заметка') as HTMLTextAreaElement).value).toBe('')
  })

  it('сохраняет введённые название, время и заметку', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<EntryForm date="2026-12-15" onSave={onSave} onCancel={vi.fn()} />)

    await user.type(screen.getByLabelText('Название'), '  Брови  ')
    fireEvent.change(screen.getByLabelText('Время'), { target: { value: '09:15' } })
    await user.type(screen.getByLabelText('Заметка'), 'к мастеру Ане')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave).toHaveBeenCalledWith({
      date: '2026-12-15',
      title: 'Брови',
      time: '09:15',
      note: 'к мастеру Ане',
    })
  })

  it('не даёт сохранить без названия и объясняет, почему', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<EntryForm date="2026-12-15" onSave={onSave} onCancel={vi.fn()} />)

    const save = screen.getByRole('button', { name: 'Сохранить' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    expect(screen.getByText(/введите название/i)).toBeTruthy()

    await user.type(screen.getByLabelText('Название'), '   ')
    expect(save.disabled).toBe(true)
  })

  it('не отправляет время и заметку, если их не заполнили', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<EntryForm date="2026-12-15" onSave={onSave} onCancel={vi.fn()} />)

    await user.type(screen.getByLabelText('Название'), 'Массаж')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledWith({ date: '2026-12-15', title: 'Массаж' })
  })

  it('по «Отмене» закрывается, ничего не сохраняя', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    const onCancel = vi.fn()
    render(<EntryForm date="2026-12-15" onSave={onSave} onCancel={onCancel} />)

    await user.type(screen.getByLabelText('Название'), 'Брови')
    await user.click(screen.getByRole('button', { name: 'Отмена' }))

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('в режиме правки заполняет поля текущими значениями', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(
      <EntryForm date="2026-12-15" entry={existing} onSave={onSave} onCancel={vi.fn()} />,
    )

    expect(screen.getByRole('heading', { name: 'Изменить процедуру' })).toBeTruthy()
    expect((screen.getByLabelText('Название') as HTMLInputElement).value).toBe('Маникюр')
    expect((screen.getByLabelText('Время') as HTMLInputElement).value).toBe('14:30')
    expect((screen.getByLabelText('Заметка') as HTMLTextAreaElement).value).toBe('к Оле')

    await user.clear(screen.getByLabelText('Название'))
    await user.type(screen.getByLabelText('Название'), 'Маникюр + гель')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledWith({
      date: '2026-12-15',
      title: 'Маникюр + гель',
      time: '14:30',
      note: 'к Оле',
    })
  })
})
