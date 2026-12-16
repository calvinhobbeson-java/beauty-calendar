// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Entry } from '../storage/store'
import { DaySheet } from './DaySheet'

afterEach(cleanup)

const morning: Entry = {
  id: 'e1',
  date: '2026-12-03',
  time: '09:30',
  title: 'Брови',
  done: false,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
}

const afternoon: Entry = {
  id: 'e2',
  date: '2026-12-03',
  time: '14:30',
  title: 'Маникюр',
  note: 'к Оле',
  done: false,
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-01T09:00:00.000Z',
}

const withoutTime: Entry = {
  id: 'e3',
  date: '2026-12-03',
  title: 'Массаж',
  done: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

const otherDay: Entry = {
  id: 'e4',
  date: '2026-12-04',
  title: 'Педикюр',
  done: false,
  createdAt: '2026-12-01T11:00:00.000Z',
  updatedAt: '2026-12-01T11:00:00.000Z',
}

describe('шторка дня: список процедур (SPEC 3.9)', () => {
  it('показывает процедуры выбранного дня со временем и заметкой', () => {
    render(
      <DaySheet
        date="2026-12-03"
        entries={[morning, afternoon, withoutTime, otherDay]}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByText('Брови')).toBeTruthy()
    expect(screen.getByText('Маникюр')).toBeTruthy()
    expect(screen.getByText('Массаж')).toBeTruthy()
    expect(screen.getByText('14:30')).toBeTruthy()
    expect(screen.getByText('к Оле')).toBeTruthy()
  })

  it('не показывает процедуры другого дня', () => {
    render(
      <DaySheet date="2026-12-03" entries={[morning, otherDay]} onClose={vi.fn()} />,
    )

    expect(screen.queryByText('Педикюр')).toBeNull()
  })

  it('ставит процедуры по времени, без времени — в конце', () => {
    render(
      <DaySheet
        date="2026-12-03"
        entries={[withoutTime, afternoon, morning]}
        onClose={vi.fn()}
      />,
    )

    const titles = Array.from(document.querySelectorAll('.entry-title')).map(
      (node) => node.textContent,
    )
    expect(titles).toEqual(['Брови', 'Маникюр', 'Массаж'])
  })

  it('на пустой день объясняет, что записей нет, и приглашает добавить', () => {
    render(
      <DaySheet date="2026-12-03" entries={[otherDay]} onClose={vi.fn()} />,
    )

    expect(screen.getByText(/ничего не запланировано/i)).toBeTruthy()
    expect(screen.getByText(/Добавьте процедуру/)).toBeTruthy()
  })

  it('кнопка «Добавить процедуру» отдаёт нажатие', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(
      <DaySheet date="2026-12-03" entries={[]} onClose={vi.fn()} onAdd={onAdd} />,
    )

    await user.click(screen.getByRole('button', { name: 'Добавить процедуру' }))

    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  it('без обработчика добавления кнопки нет', () => {
    render(<DaySheet date="2026-12-03" entries={[]} onClose={vi.fn()} />)

    expect(screen.queryByRole('button', { name: 'Добавить процедуру' })).toBeNull()
  })

  it('тап по процедуре открывает её на правку', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(
      <DaySheet
        date="2026-12-03"
        entries={[afternoon]}
        onClose={vi.fn()}
        onEdit={onEdit}
      />,
    )

    await user.click(screen.getByText('Маникюр'))

    expect(onEdit).toHaveBeenCalledWith(afternoon)
  })

  it('галочка отмечает процедуру, не открывая правку', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    const onEdit = vi.fn()
    render(
      <DaySheet
        date="2026-12-03"
        entries={[afternoon]}
        onClose={vi.fn()}
        onEdit={onEdit}
        onToggle={onToggle}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Отметить как сделанное' }))

    expect(onToggle).toHaveBeenCalledWith(afternoon)
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('без обработчика отметки галочек нет', () => {
    render(
      <DaySheet date="2026-12-03" entries={[afternoon]} onClose={vi.fn()} />,
    )

    expect(screen.queryByRole('button', { name: 'Отметить как сделанное' })).toBeNull()
  })
})
