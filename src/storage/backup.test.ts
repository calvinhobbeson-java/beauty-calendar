import { describe, expect, it } from 'vitest'
import { BACKUP_APP, backupFilename, buildBackup, serializeBackup } from './backup'
import {
  emptyState,
  SCHEMA_VERSION,
  type CalendarState,
  type Entry,
} from './store'

const entry: Entry = {
  id: 'e1',
  date: '2026-12-17',
  time: '14:30',
  title: 'Маникюр',
  note: 'к Оле',
  done: false,
  seriesId: 's1',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
}

const state: CalendarState = {
  version: SCHEMA_VERSION,
  entries: [entry],
  dayColors: { '2026-12-17': 'lavender' },
  pinnedTitles: ['Маникюр'],
}

describe('файл резервной копии (SPEC 3.13)', () => {
  it('называет файл с локальной датой и расширением .json', () => {
    expect(backupFilename(new Date(2026, 11, 17, 0, 5))).toBe(
      'beauty-calendar-2026-12-17.json',
    )
    expect(backupFilename(new Date(2026, 11, 17, 23, 55))).toBe(
      'beauty-calendar-2026-12-17.json',
    )
    expect(backupFilename(new Date(2026, 0, 5, 12, 0))).toBe(
      'beauty-calendar-2026-01-05.json',
    )
  })

  it('содержит все данные календаря, версию схемы и дату создания', () => {
    const now = new Date('2026-12-17T10:20:30.000Z')
    const backup = buildBackup(state, now)

    expect(backup).toEqual({
      app: BACKUP_APP,
      version: SCHEMA_VERSION,
      exportedAt: '2026-12-17T10:20:30.000Z',
      entries: [entry],
      dayColors: { '2026-12-17': 'lavender' },
      pinnedTitles: ['Маникюр'],
    })
  })

  it('сохраняет пустой календарь без пустого списка закреплённых', () => {
    const backup = buildBackup(emptyState(), new Date('2026-12-17T10:20:30.000Z'))

    expect(backup.entries).toEqual([])
    expect(backup.dayColors).toEqual({})
    expect(backup.version).toBe(SCHEMA_VERSION)
    expect('pinnedTitles' in backup).toBe(false)
  })

  it('не меняет исходное состояние и не делит с ним массивы', () => {
    const before = JSON.parse(JSON.stringify(state))
    const backup = buildBackup(state)

    backup.entries.push({ ...entry, id: 'e2' })
    backup.entries[0].title = 'Изменено'
    backup.dayColors['2026-12-18'] = 'rose'
    backup.pinnedTitles?.push('Брови')

    expect(state).toEqual(before)
  })

  it('сериализует читаемый JSON с отступами', () => {
    const text = serializeBackup(buildBackup(state, new Date('2026-12-17T10:20:30.000Z')))

    expect(text).toContain('\n  "entries": [')
    expect(text.endsWith('\n')).toBe(true)
    const parsed = JSON.parse(text)
    expect(parsed.app).toBe('beauty-calendar')
    expect(parsed.version).toBe(SCHEMA_VERSION)
    expect(parsed.exportedAt).toBe('2026-12-17T10:20:30.000Z')
    expect(parsed.entries).toEqual([entry])
    expect(parsed.dayColors).toEqual({ '2026-12-17': 'lavender' })
    expect(parsed.pinnedTitles).toEqual(['Маникюр'])
  })

  it('копия на 2000 записей остаётся разумного размера', () => {
    const entries: Entry[] = []
    for (let index = 0; index < 2000; index += 1) {
      const day = String((index % 28) + 1).padStart(2, '0')
      entries.push({
        id: `entry-${index}`,
        date: `2026-12-${day}`,
        time: '14:30',
        title: 'Маникюр с гель-лаком',
        note: 'к Оле, взять с собой кутикульное масло',
        done: index % 3 === 0,
        createdAt: '2026-12-01T10:00:00.000Z',
        updatedAt: '2026-12-10T10:00:00.000Z',
      })
    }
    const bigState: CalendarState = {
      version: SCHEMA_VERSION,
      entries,
      dayColors: { '2026-12-17': 'lavender' },
    }

    const text = serializeBackup(buildBackup(bigState))
    expect(JSON.parse(text).entries).toHaveLength(2000)
    expect(text.length).toBeLessThan(1_000_000)
  })
})
