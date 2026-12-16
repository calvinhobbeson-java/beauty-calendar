// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EntryForm } from './EntryForm'

afterEach(cleanup)

const knownTitles = ['Маникюр', 'Брови', 'Маникюр с гель-лаком']

/** Список подсказок под полем названия. */
function suggestions() {
  return screen.getByRole('list', { name: 'Подсказки названий' })
}

describe('подсказки названий в форме (SPEC 3.10)', () => {
  it('без истории подсказок нет', async () => {
    const user = userEvent.setup()
    render(<EntryForm date="2026-12-15" onSave={vi.fn()} onCancel={vi.fn()} />)

    await user.type(screen.getByLabelText('Название'), 'ма')

    expect(screen.queryByRole('list', { name: 'Подсказки названий' })).toBeNull()
  })

  it('до начала ввода подсказки скрыты', () => {
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.queryByRole('list', { name: 'Подсказки названий' })).toBeNull()
  })

  it('при вводе показывает ранее введённые названия и не показывает лишние', async () => {
    const user = userEvent.setup()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Название'), 'ма')

    expect(within(suggestions()).getByRole('button', { name: 'Маникюр' })).toBeTruthy()
    expect(within(suggestions()).getByRole('button', { name: 'Маникюр с гель-лаком' })).toBeTruthy()
    expect(within(suggestions()).queryByRole('button', { name: 'Брови' })).toBeNull()
  })

  it('подставляет подсказку одним касанием и не сохраняет запись', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )

    const input = screen.getByLabelText('Название') as HTMLInputElement
    await user.type(input, 'ма')
    await user.click(within(suggestions()).getByRole('button', { name: 'Маникюр' }))

    expect(input.value).toBe('Маникюр')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('после подстановки точное совпадение больше не подсказывается', async () => {
    const user = userEvent.setup()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    const input = screen.getByLabelText('Название') as HTMLInputElement
    await user.type(input, 'ма')
    await user.click(within(suggestions()).getByRole('button', { name: 'Маникюр' }))

    // «Маникюр» уже введён целиком, а длинное название всё ещё может пригодиться.
    expect(within(suggestions()).queryByRole('button', { name: 'Маникюр' })).toBeNull()
  })

  it('подсказка работает при вводе в другом регистре', async () => {
    const user = userEvent.setup()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Название'), 'МА')

    expect(within(suggestions()).getByRole('button', { name: 'Маникюр' })).toBeTruthy()
  })

  it('после подстановки запись сохраняется с точным названием', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Название'), 'ма')
    await user.click(within(suggestions()).getByRole('button', { name: 'Маникюр' }))
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledWith({ date: '2026-12-15', title: 'Маникюр' })
  })

  it('в режиме правки с уже введённым названием подсказка не мешает', async () => {
    render(
      <EntryForm
        date="2026-12-15"
        entry={{
          id: 'e1',
          date: '2026-12-15',
          title: 'Маникюр',
          done: false,
          createdAt: '2026-12-01T10:00:00.000Z',
          updatedAt: '2026-12-01T10:00:00.000Z',
        }}
        knownTitles={knownTitles}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    // «Маникюр» уже введён — подсказывать его снова не нужно.
    const list = screen.queryByRole('list', { name: 'Подсказки названий' })
    if (list) {
      expect(within(list).queryByRole('button', { name: 'Маникюр' })).toBeNull()
    }
  })
})
