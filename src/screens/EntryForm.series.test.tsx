// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Entry } from '../storage/store'
import { EntryForm } from './EntryForm'

afterEach(cleanup)

const seriesEntry: Entry = {
  id: 'e1',
  date: '2026-12-15',
  time: '14:30',
  title: 'Маникюр',
  note: 'к Оле',
  done: false,
  seriesId: 'series-a',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

describe('выбор области правки и удаления серии (SPEC 3.12)', () => {
  it('без seriesCount выбора области нет, сохранение передаёт один аргумент', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        entry={seriesEntry}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.queryByRole('radio')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0]).toHaveLength(1)
    expect(onSave).toHaveBeenCalledWith({
      date: '2026-12-15',
      title: 'Маникюр',
      time: '14:30',
      note: 'к Оле',
    })
  })

  it('серия из одной даты не спрашивает про всю серию', () => {
    render(
      <EntryForm
        date="2026-12-15"
        entry={seriesEntry}
        seriesCount={1}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('в серии из нескольких дат спрашивает «только эту» или «всю серию»', () => {
    render(
      <EntryForm
        date="2026-12-15"
        entry={seriesEntry}
        seriesCount={3}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    const onlyThis = screen.getByRole('radio', {
      name: 'Только эту дату',
    }) as HTMLInputElement
    const wholeSeries = screen.getByRole('radio', {
      name: 'Всю серию',
    }) as HTMLInputElement

    expect(onlyThis.checked).toBe(true)
    expect(wholeSeries.checked).toBe(false)
    expect(screen.getByText(/записей в серии: 3/i)).toBeTruthy()
  })

  it('по умолчанию сохраняет только одну дату и передаёт один аргумент', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        entry={seriesEntry}
        seriesCount={3}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0]).toHaveLength(1)
    expect(onSave).toHaveBeenCalledWith({
      date: '2026-12-15',
      title: 'Маникюр',
      time: '14:30',
      note: 'к Оле',
    })
  })

  it('«Всю серию» при сохранении передаёт область series', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        entry={seriesEntry}
        seriesCount={3}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('radio', { name: 'Всю серию' }))
    await user.clear(screen.getByLabelText('Название'))
    await user.type(screen.getByLabelText('Название'), 'Маникюр + гель')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledWith(
      {
        date: '2026-12-15',
        title: 'Маникюр + гель',
        time: '14:30',
        note: 'к Оле',
      },
      'series',
    )
  })

  it('«Всю серию» при удалении предупреждает и передаёт область series', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        entry={seriesEntry}
        seriesCount={3}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        onDelete={onDelete}
      />,
    )

    await user.click(screen.getByRole('radio', { name: 'Всю серию' }))
    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))

    expect(screen.getByText(/удалить всю серию «Маникюр»/i)).toBeTruthy()
    expect(screen.getByText(/все записи серии/i)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete).toHaveBeenCalledWith(seriesEntry, 'series')
  })

  it('удаление с областью по умолчанию передаёт только запись', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(
      <EntryForm
        date="2026-12-15"
        entry={seriesEntry}
        seriesCount={3}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        onDelete={onDelete}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Удалить процедуру' }))
    expect(screen.getByText(/удалить «Маникюр»/i)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete.mock.calls[0]).toHaveLength(1)
    expect(onDelete).toHaveBeenCalledWith(seriesEntry)
  })
})
