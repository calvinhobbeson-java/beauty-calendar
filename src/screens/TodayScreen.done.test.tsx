// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Entry } from '../storage/store'
import { TodayScreen } from './TodayScreen'

afterEach(cleanup)

const pending: Entry = {
  id: 'e1',
  date: '2026-12-15',
  time: '14:30',
  title: 'Маникюр',
  done: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

const done: Entry = {
  id: 'e2',
  date: '2026-12-15',
  title: 'Брови',
  done: true,
  createdAt: '2026-12-02T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
}

describe('галочка «сделано» в списке (SPEC 3.5)', () => {
  it('у несделанной процедуры есть отметка, которая не нажата', () => {
    render(<TodayScreen date="2026-12-15" entries={[pending]} onToggle={vi.fn()} />)

    const button = screen.getByRole('button', { name: 'Отметить как сделанное' })
    expect(button.getAttribute('aria-pressed')).toBe('false')
  })

  it('касание ставит отметку без открытия формы', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    const onEdit = vi.fn()
    render(
      <TodayScreen
        date="2026-12-15"
        entries={[pending]}
        onToggle={onToggle}
        onEdit={onEdit}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Отметить как сделанное' }))

    expect(onToggle).toHaveBeenCalledWith(pending)
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('у сделанной процедуры отметка нажата, и её можно снять', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(<TodayScreen date="2026-12-15" entries={[done]} onToggle={onToggle} />)

    const button = screen.getByRole('button', { name: 'Сделано' })
    expect(button.getAttribute('aria-pressed')).toBe('true')

    await user.click(button)

    expect(onToggle).toHaveBeenCalledWith(done)
  })

  it('сделанная процедура остаётся видимой, но приглушённой', () => {
    render(<TodayScreen date="2026-12-15" entries={[done]} />)

    expect(screen.getByText('Брови')).toBeTruthy()
    expect(document.querySelector('li.is-done')).toBeTruthy()
  })

  it('без обработчика отметки в списке нет кнопок-галочек', () => {
    render(<TodayScreen date="2026-12-15" entries={[pending]} />)

    expect(screen.queryByRole('button', { name: 'Отметить как сделанное' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Сделано' })).toBeNull()
  })

  it('тап по галочке не считается тапом по записи', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(
      <TodayScreen
        date="2026-12-15"
        entries={[pending]}
        onToggle={vi.fn()}
        onEdit={onEdit}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Отметить как сделанное' }))

    expect(onEdit).not.toHaveBeenCalled()
  })
})
