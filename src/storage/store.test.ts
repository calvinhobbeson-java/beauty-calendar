import { describe, expect, it } from 'vitest'
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  createStore,
  emptyState,
  parseState,
  serializeState,
  type Entry,
  type StorageLike,
} from './store'

function memoryStorage(initial: Record<string, string> = {}): StorageLike & {
  snapshot: () => Record<string, string>
} {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    removeItem: (key) => {
      data.delete(key)
    },
    snapshot: () => Object.fromEntries(data),
  }
}

const manicure: Entry = {
  id: 'e1',
  date: '2026-12-15',
  time: '14:30',
  title: 'Маникюр',
  note: 'к Оле',
  done: false,
  seriesId: 'e1',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

const massage: Entry = {
  id: 'e2',
  date: '2026-12-16',
  title: 'Массаж',
  done: true,
  createdAt: '2026-12-02T09:30:00.000Z',
  updatedAt: '2026-12-02T09:30:00.000Z',
}

describe('модель данных', () => {
  it('пустое состояние — первая версия схемы, без записей и цветов', () => {
    expect(emptyState()).toEqual({
      version: SCHEMA_VERSION,
      entries: [],
      dayColors: {},
    })
  })
})

describe('чтение сохранённых данных', () => {
  it('отсутствие ключа даёт пустое состояние без предупреждения', () => {
    const { state, warning } = parseState(null)
    expect(state).toEqual(emptyState())
    expect(warning).toBeNull()
  })

  it('возвращает ровно то, что сохранили', () => {
    const saved = {
      version: SCHEMA_VERSION,
      entries: [manicure, massage],
      dayColors: { '2026-12-15': 'rose' },
    }
    const { state, warning } = parseState(serializeState(saved))
    expect(warning).toBeNull()
    expect(state).toEqual(saved)
  })

  it('битый JSON не роняет приложение: пустое состояние и предупреждение', () => {
    const { state, warning } = parseState('{"version": 1, "entries": [')
    expect(state).toEqual(emptyState())
    expect(warning).toMatch(/поврежд/i)
  })

  it('чужая будущая версия схемы не читается как своя', () => {
    const future = JSON.stringify({
      version: SCHEMA_VERSION + 1,
      entries: [manicure],
      dayColors: {},
    })
    const { state, warning } = parseState(future)
    expect(state).toEqual(emptyState())
    expect(warning).toMatch(/верси/i)
  })

  it('отбрасывает записи неверной формы, валидные оставляет', () => {
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      entries: [
        manicure,
        { id: 'bad-1', date: '15.12.2026', title: 'Кривая дата', done: false },
        { id: 'bad-2', date: '2026-02-30', title: 'Несуществующий день', done: false },
        { id: 'bad-3', date: '2026-12-15', title: '   ', done: false },
        { id: 'bad-4', date: '2026-12-15', title: 'Кривое время', time: '25:70', done: false },
        { id: 'bad-5', date: '2026-12-15', title: 'Без отметки', done: 'yes' },
        { nope: true },
      ],
      dayColors: {},
    })
    const { state, warning } = parseState(raw)
    expect(state.entries).toEqual([manicure])
    expect(warning).toMatch(/запис/i)
  })

  it('отбрасывает цвета дней неверного формата', () => {
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      entries: [],
      dayColors: {
        '2026-12-15': 'rose',
        'не-дата': 'rose',
        '2026-12-16': '#FF0000',
        '2026-12-17': '',
      },
    })
    const { state, warning } = parseState(raw)
    expect(state.dayColors).toEqual({ '2026-12-15': 'rose' })
    expect(warning).toMatch(/цвет/i)
  })

  it('не падает, если вместо объекта массив или строка', () => {
    expect(parseState('[]').state).toEqual(emptyState())
    expect(parseState('"строка"').state).toEqual(emptyState())
    expect(parseState('null').state).toEqual(emptyState())
  })
})

describe('запись данных', () => {
  it('сохраняет под стабильным ключом', () => {
    const storage = memoryStorage()
    const store = createStore(storage)
    store.save({ version: SCHEMA_VERSION, entries: [manicure], dayColors: {} })
    expect(Object.keys(storage.snapshot())).toEqual([STORAGE_KEY])
  })

  it('после сохранения чтение возвращает те же данные', () => {
    const storage = memoryStorage()
    const store = createStore(storage)
    const state = {
      version: SCHEMA_VERSION,
      entries: [manicure, massage],
      dayColors: { '2026-12-16': 'lavender' },
    }
    store.save(state)
    expect(store.load().state).toEqual(state)
  })

  it('не трогает сохранённые данные, если их невозможно прочитать', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: 'сломано' })
    const store = createStore(storage)
    expect(store.load().warning).toBeTruthy()
    expect(storage.snapshot()[STORAGE_KEY]).toBe('сломано')
  })
})
