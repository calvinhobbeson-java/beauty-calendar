// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Entry } from '../storage/store'
import { TodayScreen } from './TodayScreen'

afterEach(cleanup)

const manicure: Entry = {
  id: 'e1',
  date: '2026-12-15',
  time: '14:30',
  title: 'Маникюр',
  done: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

describe('действия на экране «Сегодня» (SPEC 3.1)', () => {
  it('кнопка «+» добавляет процедуру на сегодня', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<TodayScreen date="2026-12-15" entries={[]} onAdd={onAdd} />)

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))

    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  it('без обработчика добавления кнопки «+» нет', () => {
    render(<TodayScreen date="2026-12-15" entries={[]} />)
    expect(screen.queryByRole('button', { name: 'Добавить процедуру' })).toBeNull()
  })

  it('нажатие на запись открывает её на редактирование', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(<TodayScreen date="2026-12-15" entries={[manicure]} onEdit={onEdit} />)

    await user.click(screen.getByText('Маникюр'))

    expect(onEdit).toHaveBeenCalledWith(manicure)
  })

  it('без обработчика записи не превращаются в кнопки', () => {
    render(<TodayScreen date="2026-12-15" entries={[manicure]} />)
    expect(screen.queryByRole('button', { name: /Маникюр/ })).toBeNull()
  })
})
