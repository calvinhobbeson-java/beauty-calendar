import { describe, expect, it } from 'vitest'
import { buildBackup, serializeBackup } from './backup'
import { parseBackup, type RestoreOutcome } from './restore'
import { SCHEMA_VERSION, type CalendarState, type Entry } from './store'

const entries: Entry[] = [
  {
    id: 'e1',
    date: '2026-12-17',
    time: '14:30',
    title: 'Маникюр',
    note: 'к Оле',
    done: false,
    seriesId: 's1',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'e2',
    date: '2026-12-18',
    title: 'Брови',
    done: true,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
  },
]

const restoredState: CalendarState = {
  version: SCHEMA_VERSION,
  entries,
  dayColors: { '2026-12-17': 'lavender', '2026-12-20': 'rose' },
  pinnedTitles: ['Маникюр'],
}

function expectError(outcome: RestoreOutcome): string {
  expect(outcome.ok).toBe(false)
  if (outcome.ok) return ''
  expect(outcome.error.length).toBeGreaterThan(0)
  return outcome.error
}

function backupText(state: CalendarState): string {
  return serializeBackup(
    buildBackup(state, new Date('2026-12-17T10:20:30.000Z')),
  )
}

describe('восстановление из файла копии (SPEC 3.13)', () => {
  it('возвращает все данные из файла копии без потерь', () => {
    const outcome = parseBackup(backupText(restoredState))

    expect(outcome).toEqual({ ok: true, state: restoredState })
  })

  it('восстанавливает пустой календарь без пустого списка закреплённых', () => {
    const empty: CalendarState = {
      version: SCHEMA_VERSION,
      entries: [],
      dayColors: {},
    }

    const outcome = parseBackup(backupText(empty))

    expect(outcome).toEqual({ ok: true, state: empty })
    if (outcome.ok) {
      expect('pinnedTitles' in outcome.state).toBe(false)
    }
  })

  it('отклоняет не-JSON с понятной ошибкой', () => {
    const error = expectError(parseBackup('это не json'))
    expect(error).toMatch(/прочитать файл/i)
  })

  it('отклоняет файл, который не является объектом', () => {
    for (const raw of ['[]', '"текст"', 'null', '42']) {
      const error = expectError(parseBackup(raw))
      expect(error).toMatch(/повреждён/i)
    }
  })

  it('отклоняет чужой файл', () => {
    const foreign = JSON.stringify({
      app: 'other-app',
      version: SCHEMA_VERSION,
      exportedAt: '2026-12-17T10:20:30.000Z',
      entries: [],
      dayColors: {},
    })
    expect(expectError(parseBackup(foreign))).toMatch(
      /не файл резервной копии/i,
    )

    const noApp = JSON.stringify({ version: SCHEMA_VERSION, entries: [] })
    expect(expectError(parseBackup(noApp))).toMatch(
      /не файл резервной копии/i,
    )
  })

  it('отклоняет копию, сохранённую более новой версией приложения', () => {
    const future = JSON.stringify({
      app: 'beauty-calendar',
      version: SCHEMA_VERSION + 1,
      exportedAt: '2026-12-17T10:20:30.000Z',
      entries: [],
      dayColors: {},
    })

    expect(expectError(parseBackup(future))).toMatch(/более новой версией/i)
  })

  it('отклоняет повреждённую версию схемы', () => {
    for (const version of [0, -1, 1.5, '1', null]) {
      const raw = JSON.stringify({
        app: 'beauty-calendar',
        version,
        exportedAt: '2026-12-17T10:20:30.000Z',
        entries: [],
        dayColors: {},
      })
      expect(expectError(parseBackup(raw))).toMatch(/повреждён/i)
    }
  })

  it('отклоняет копию без обязательных полей или с неверным их типом', () => {
    const base = {
      app: 'beauty-calendar',
      version: SCHEMA_VERSION,
      exportedAt: '2026-12-17T10:20:30.000Z',
      entries: [],
      dayColors: {},
    }

    expect(
      expectError(parseBackup(JSON.stringify({ ...base, entries: undefined }))),
    ).toMatch(/повреждён/i)
    expect(
      expectError(parseBackup(JSON.stringify({ ...base, entries: {} }))),
    ).toMatch(/повреждён/i)
    expect(
      expectError(
        parseBackup(JSON.stringify({ ...base, dayColors: undefined })),
      ),
    ).toMatch(/повреждён/i)
    expect(
      expectError(parseBackup(JSON.stringify({ ...base, dayColors: [] }))),
    ).toMatch(/повреждён/i)
    expect(
      expectError(
        parseBackup(JSON.stringify({ ...base, pinnedTitles: 'Маникюр' })),
      ),
    ).toMatch(/повреждён/i)
  })

  it('отклоняет копию с повреждённой записью, а не теряет её молча', () => {
    const base = {
      app: 'beauty-calendar',
      version: SCHEMA_VERSION,
      exportedAt: '2026-12-17T10:20:30.000Z',
      dayColors: {},
    }
    const brokenEntries = [
      { ...entries[0], date: '2026-02-30' },
      { ...entries[0], title: '   ' },
      { ...entries[0], time: '25:00' },
      { ...entries[0], done: 'нет' },
      { ...entries[0], id: '' },
      'не запись',
    ]

    for (const broken of brokenEntries) {
      expect(
        expectError(
          parseBackup(JSON.stringify({ ...base, entries: [entries[1], broken] })),
        ),
      ).toMatch(/повреждён/i)
    }
  })

  it('отклоняет копию с повреждённым цветом дня', () => {
    const base = {
      app: 'beauty-calendar',
      version: SCHEMA_VERSION,
      exportedAt: '2026-12-17T10:20:30.000Z',
      entries: [],
    }

    expect(
      expectError(
        parseBackup(
          JSON.stringify({ ...base, dayColors: { '2026-12-17': 'не цвет' } }),
        ),
      ),
    ).toMatch(/повреждён/i)
    expect(
      expectError(
        parseBackup(
          JSON.stringify({ ...base, dayColors: { '2026-02-30': 'rose' } }),
        ),
      ),
    ).toMatch(/повреждён/i)
  })

  it('отклоняет копию с повреждёнными закреплёнными названиями', () => {
    const raw = JSON.stringify({
      app: 'beauty-calendar',
      version: SCHEMA_VERSION,
      exportedAt: '2026-12-17T10:20:30.000Z',
      entries: [],
      dayColors: {},
      pinnedTitles: ['Маникюр', 42],
    })

    expect(expectError(parseBackup(raw))).toMatch(/повреждён/i)
  })
})
