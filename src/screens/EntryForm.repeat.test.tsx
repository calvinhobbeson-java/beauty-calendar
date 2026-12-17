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
  title: 'Маникюр',
  done: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

describe('настройка повтора в форме (SPEC 3.11)', () => {
  it('в режиме создания есть переключатель «Повторять», поля скрыты', () => {
    render(<EntryForm date="2026-12-15" onSave={vi.fn()} onCancel={vi.fn()} />)

    const toggle = screen.getByLabelText('Повторять') as HTMLInputElement
    expect(toggle.checked).toBe(false)
    expect(screen.queryByLabelText('Каждые')).toBeNull()
    expect(screen.queryByLabelText('Повторять до')).toBeNull()
  })

  it('переключатель показывает шаг, единицу и дату окончания', async () => {
    const user = userEvent.setup()
    render(<EntryForm date="2026-12-15" onSave={vi.fn()} onCancel={vi.fn()} />)

    await user.click(screen.getByLabelText('Повторять'))

    expect((screen.getByLabelText('Каждые') as HTMLInputElement).value).toBe('1')
    const unit = screen.getByLabelText('Единица повтора') as HTMLSelectElement
    expect(unit.value).toBe('days')
    expect((screen.getByLabelText('Повторять до') as HTMLInputElement).value).toBe('')
  })

  it('без даты окончания сохранить нельзя, причина понятна', async () => {
    const user = userEvent.setup()
    render(<EntryForm date="2026-12-15" onSave={vi.fn()} onCancel={vi.fn()} />)

    await user.type(screen.getByLabelText('Название'), 'Маникюр')
    await user.click(screen.getByLabelText('Повторять'))

    const save = screen.getByRole('button', { name: 'Сохранить' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    expect(screen.getByText(/дату окончания/i)).toBeTruthy()
  })

  it('дата окончания раньше первой даты блокирует сохранение', async () => {
    const user = userEvent.setup()
    render(<EntryForm date="2026-12-15" onSave={vi.fn()} onCancel={vi.fn()} />)

    await user.type(screen.getByLabelText('Название'), 'Маникюр')
    await user.click(screen.getByLabelText('Повторять'))
    fireEvent.change(screen.getByLabelText('Повторять до'), {
      target: { value: '2026-12-14' },
    })

    expect(
      (screen.getByRole('button', { name: 'Сохранить' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(screen.getByText(/раньше/i)).toBeTruthy()
  })

  it('нулевой шаг блокирует сохранение и объясняет почему', async () => {
    const user = userEvent.setup()
    render(<EntryForm date="2026-12-15" onSave={vi.fn()} onCancel={vi.fn()} />)

    await user.type(screen.getByLabelText('Название'), 'Маникюр')
    await user.click(screen.getByLabelText('Повторять'))
    fireEvent.change(screen.getByLabelText('Повторять до'), {
      target: { value: '2027-01-15' },
    })
    fireEvent.change(screen.getByLabelText('Каждые'), { target: { value: '0' } })

    expect(
      (screen.getByRole('button', { name: 'Сохранить' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(screen.getByText(/шаг/i)).toBeTruthy()
  })

  it('корректный повтор сохраняется в черновике', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<EntryForm date="2026-12-15" onSave={onSave} onCancel={vi.fn()} />)

    await user.type(screen.getByLabelText('Название'), 'Маникюр')
    await user.click(screen.getByLabelText('Повторять'))
    fireEvent.change(screen.getByLabelText('Каждые'), { target: { value: '3' } })
    fireEvent.change(screen.getByLabelText('Единица повтора'), {
      target: { value: 'weeks' },
    })
    fireEvent.change(screen.getByLabelText('Повторять до'), {
      target: { value: '2027-03-31' },
    })
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledWith({
      date: '2026-12-15',
      title: 'Маникюр',
      repeat: { every: 3, unit: 'weeks', until: '2027-03-31' },
    })
  })

  it('выключенный повтор не попадает в черновик', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<EntryForm date="2026-12-15" onSave={onSave} onCancel={vi.fn()} />)

    await user.type(screen.getByLabelText('Название'), 'Брови')
    await user.click(screen.getByLabelText('Повторять'))
    await user.click(screen.getByLabelText('Повторять'))
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledWith({ date: '2026-12-15', title: 'Брови' })
  })

  it('в режиме правки настройки повтора нет', () => {
    render(
      <EntryForm date="2026-12-15" entry={existing} onSave={vi.fn()} onCancel={vi.fn()} />,
    )

    expect(screen.queryByLabelText('Повторять')).toBeNull()
  })
})
