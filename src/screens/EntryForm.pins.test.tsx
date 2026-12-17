// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EntryForm } from './EntryForm'

afterEach(cleanup)

const knownTitles = ['Маникюр', 'Брови', 'Массаж']

function suggestions() {
  return screen.getByRole('list', { name: 'Подсказки названий' })
}

function pinPanel() {
  return screen.getByRole('list', { name: 'Частые названия' })
}

describe('закрепление частых названий в форме (SPEC 3.10)', () => {
  it('без обработчика закрепления кнопки нет', () => {
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Частые названия' })).toBeNull()
  })

  it('без истории названий кнопки нет', () => {
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={[]}
        onTogglePin={vi.fn()}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Частые названия' })).toBeNull()
  })

  it('кнопка раскрывает список частых названий с переключателями', async () => {
    const user = userEvent.setup()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        pinnedTitles={[]}
        onTogglePin={vi.fn()}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    const toggle = screen.getByRole('button', { name: 'Частые названия' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('list', { name: 'Частые названия' })).toBeNull()

    await user.click(toggle)

    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(within(pinPanel()).getByRole('button', { name: 'Закрепить «Маникюр»' }).getAttribute('aria-pressed')).toBe('false')
    expect(within(pinPanel()).getByRole('button', { name: 'Закрепить «Брови»' })).toBeTruthy()
    expect(within(pinPanel()).getByRole('button', { name: 'Закрепить «Массаж»' })).toBeTruthy()
  })

  it('нажатие переключателя закрепляет название и не сохраняет запись', async () => {
    const user = userEvent.setup()
    const onTogglePin = vi.fn()
    const onSave = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        pinnedTitles={[]}
        onTogglePin={onTogglePin}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Частые названия' }))
    await user.click(within(pinPanel()).getByRole('button', { name: 'Закрепить «Маникюр»' }))

    expect(onTogglePin).toHaveBeenCalledWith('Маникюр')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('закреплённое название помечено нажатым переключателем', async () => {
    const user = userEvent.setup()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        pinnedTitles={['Маникюр']}
        onTogglePin={vi.fn()}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Частые названия' }))

    const pinned = within(pinPanel()).getByRole('button', { name: 'Открепить «Маникюр»' })
    expect(pinned.getAttribute('aria-pressed')).toBe('true')
    expect(
      within(pinPanel()).getByRole('button', { name: 'Закрепить «Брови»' }).getAttribute('aria-pressed'),
    ).toBe('false')
  })

  it('нажатие на закреплённом названии отдаёт снятие закрепления', async () => {
    const user = userEvent.setup()
    const onTogglePin = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        pinnedTitles={['Маникюр']}
        onTogglePin={onTogglePin}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Частые названия' }))
    await user.click(within(pinPanel()).getByRole('button', { name: 'Открепить «Маникюр»' }))

    expect(onTogglePin).toHaveBeenCalledWith('Маникюр')
  })

  it('закреплённое название стоит первым даже при вводе другой буквы', async () => {
    const user = userEvent.setup()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        pinnedTitles={['Маникюр']}
        onTogglePin={vi.fn()}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Название'), 'бр')

    const buttons = within(suggestions()).getAllByRole('button')
    expect(buttons).toHaveLength(2)
    expect(buttons[0]).toBe(
      within(suggestions()).getByRole('button', { name: 'Маникюр' }),
    )
    expect(buttons[1].textContent).toBe('Брови')
    expect(buttons[0].className).toContain('suggestion--pinned')
  })

  it('закреплённое название подставляется одним касанием и не сохраняет запись', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={knownTitles}
        pinnedTitles={['Маникюр']}
        onTogglePin={vi.fn()}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )

    const input = screen.getByLabelText('Название') as HTMLInputElement
    await user.type(input, 'бр')
    await user.click(within(suggestions()).getByRole('button', { name: 'Маникюр' }))

    expect(input.value).toBe('Маникюр')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('закреплённое название вне истории тоже можно открепить в списке', async () => {
    const user = userEvent.setup()
    render(
      <EntryForm
        date="2026-12-15"
        knownTitles={['Брови']}
        pinnedTitles={['Педикюр']}
        onTogglePin={vi.fn()}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Частые названия' }))

    expect(
      within(pinPanel()).getByRole('button', { name: 'Открепить «Педикюр»' }).getAttribute('aria-pressed'),
    ).toBe('true')
    expect(within(pinPanel()).getByRole('button', { name: 'Закрепить «Брови»' })).toBeTruthy()
  })
})
