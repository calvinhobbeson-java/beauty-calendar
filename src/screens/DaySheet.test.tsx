// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DaySheet } from './DaySheet'
import { DAY_COLORS } from '../ui/tokens'

afterEach(cleanup)

describe('шторка дня: цвет из палитры (SPEC 3.7)', () => {
  it('показывает дату открытого дня', () => {
    render(<DaySheet date="2026-12-03" onClose={vi.fn()} />)

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Четверг, 3 декабря',
    )
  })

  it('предлагает все 12 цветов палитры', () => {
    render(<DaySheet date="2026-12-03" onClose={vi.fn()} />)

    for (const color of DAY_COLORS) {
      expect(screen.getByRole('button', { name: color.name })).toBeTruthy()
    }
    expect(DAY_COLORS).toHaveLength(12)
  })

  it('помечает выбранный цвет', () => {
    render(<DaySheet date="2026-12-03" colorId="mint" onClose={vi.fn()} />)

    expect(
      screen.getByRole('button', { name: 'Мятный сорбет' }).getAttribute('aria-pressed'),
    ).toBe('true')
    expect(
      screen.getByRole('button', { name: 'Лаванда' }).getAttribute('aria-pressed'),
    ).toBe('false')
  })

  it('отдаёт выбранный цвет одним касанием', async () => {
    const user = userEvent.setup()
    const onPickColor = vi.fn()
    render(
      <DaySheet date="2026-12-03" onClose={vi.fn()} onPickColor={onPickColor} />,
    )

    await user.click(screen.getByRole('button', { name: 'Лаванда' }))

    expect(onPickColor).toHaveBeenCalledTimes(1)
    expect(onPickColor).toHaveBeenCalledWith('lavender')
  })

  it('позволяет снять цвет', async () => {
    const user = userEvent.setup()
    const onClearColor = vi.fn()
    render(
      <DaySheet
        date="2026-12-03"
        colorId="mint"
        onClose={vi.fn()}
        onClearColor={onClearColor}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Убрать цвет' }))

    expect(onClearColor).toHaveBeenCalledTimes(1)
  })

  it('не предлагает снять цвет, если его нет', () => {
    render(<DaySheet date="2026-12-03" onClose={vi.fn()} />)

    expect(screen.queryByRole('button', { name: 'Убрать цвет' })).toBeNull()
  })

  it('закрывается кнопкой «Готово»', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<DaySheet date="2026-12-03" onClose={onClose} />)

    await user.click(screen.getByRole('button', { name: 'Готово' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('поясняет, что цвет относится ко всему дню', () => {
    render(<DaySheet date="2026-12-03" onClose={vi.fn()} />)

    expect(
      screen.getByText('Цвет относится ко всему дню, а не к отдельной процедуре.'),
    ).toBeTruthy()
  })
})
