import { describe, expect, it } from 'vitest'
import type { Entry } from '../storage/store'
import { datesWithEntries } from './entryDates'

function entry(date: string, title = 'Маникюр'): Entry {
  return {
    id: `id-${date}-${title}`,
    date,
    title,
    done: false,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  }
}

describe('дни с записями (SPEC 3.8)', () => {
  it('на пустом календаре дней нет', () => {
    expect(datesWithEntries([]).size).toBe(0)
  })

  it('собирает даты записей', () => {
    const dates = datesWithEntries([
      entry('2026-12-03'),
      entry('2026-12-16'),
      entry('2027-01-05'),
    ])
    expect(dates.has('2026-12-03')).toBe(true)
    expect(dates.has('2026-12-16')).toBe(true)
    expect(dates.has('2027-01-05')).toBe(true)
  })

  it('не отмечает дни без записей', () => {
    const dates = datesWithEntries([entry('2026-12-03')])
    expect(dates.has('2026-12-04')).toBe(false)
  })

  it('несколько записей одного дня дают одну дату', () => {
    const dates = datesWithEntries([
      entry('2026-12-03', 'Маникюр'),
      entry('2026-12-03', 'Брови'),
    ])
    expect(dates.size).toBe(1)
    expect(dates.has('2026-12-03')).toBe(true)
  })

  it('сделанная запись всё равно отмечает день', () => {
    const done = { ...entry('2026-12-03'), done: true }
    expect(datesWithEntries([done]).has('2026-12-03')).toBe(true)
  })

  it('не меняет исходный список', () => {
    const entries = [entry('2026-12-03'), entry('2026-12-16')]
    const snapshot = entries.map((item) => item.date)
    datesWithEntries(entries)
    expect(entries.map((item) => item.date)).toEqual(snapshot)
    expect(entries).toHaveLength(2)
  })
})
