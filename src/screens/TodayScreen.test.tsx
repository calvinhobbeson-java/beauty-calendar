// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { Entry } from '../storage/store'
import { TodayScreen } from './TodayScreen'

afterEach(cleanup)

const manicure: Entry = {
  id: 'e1',
  date: '2026-12-15',
  time: '14:30',
  title: 'Маникюр',
  note: 'к Оле',
  done: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

const brows: Entry = {
  id: 'e2',
  date: '2026-12-15',
  title: 'Брови',
  done: true,
  createdAt: '2026-12-02T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
}

describe('экран «Сегодня» (SPEC 3.1)', () => {
  it('показывает сегодняшнюю дату словами', () => {
    render(<TodayScreen date="2026-12-15" entries={[]} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Вторник, 15 декабря',
    )
  })

  it('показывает время, название и заметку процедуры', () => {
    render(<TodayScreen date="2026-12-15" entries={[manicure]} />)
    expect(screen.getByText('Маникюр')).toBeTruthy()
    expect(screen.getByText('14:30')).toBeTruthy()
    expect(screen.getByText('к Оле')).toBeTruthy()
  })

  it('на пустой день пишет понятную фразу, а не пустой экран', () => {
    render(<TodayScreen date="2026-12-15" entries={[]} />)
    expect(screen.getByText(/ничего не запланировано/i)).toBeTruthy()
  })

  it('не показывает пустое сообщение, когда записи есть', () => {
    render(<TodayScreen date="2026-12-15" entries={[manicure]} />)
    expect(screen.queryByText(/ничего не запланировано/i)).toBeNull()
  })

  it('отмечает сделанную процедуру', () => {
    render(<TodayScreen date="2026-12-15" entries={[manicure, brows]} />)
    expect(screen.getByLabelText('Сделано')).toBeTruthy()
  })

  it('показывает процедуру без времени, не оставляя пустое место непонятным', () => {
    render(<TodayScreen date="2026-12-15" entries={[brows]} />)
    expect(screen.getByText('Брови')).toBeTruthy()
  })
})
