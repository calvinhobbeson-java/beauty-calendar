// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  type CalendarState,
  type Entry,
} from '../storage/store'
import { todayISO } from '../lib/date'

const originalCreate = URL.createObjectURL
const originalRevoke = URL.revokeObjectURL

let downloadedBlob: Blob | undefined

beforeEach(() => {
  window.localStorage.clear()
  downloadedBlob = undefined
  URL.createObjectURL = vi.fn((value: Blob) => {
    downloadedBlob = value
    return 'blob:backup-url'
  })
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  cleanup()
  URL.createObjectURL = originalCreate
  URL.revokeObjectURL = originalRevoke
  vi.restoreAllMocks()
})

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(blob)
  })
}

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

const seeded: CalendarState = {
  version: SCHEMA_VERSION,
  entries,
  dayColors: { '2026-12-17': 'lavender', '2026-12-20': 'rose' },
  pinnedTitles: ['Маникюр'],
}

describe('сохранение копии в файл в приложении (SPEC 3.13)', () => {
  it('скачивает .json со всеми записями, цветами, закреплениями и версией', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    const user = userEvent.setup()
    render(<App />)

    await user.click(
      screen.getByRole('button', { name: 'Сохранить копию в файл' }),
    )

    expect(clickSpy).toHaveBeenCalledTimes(1)
    const anchor = clickSpy.mock.instances[0] as unknown as HTMLAnchorElement
    expect(anchor.download).toBe(`beauty-calendar-${todayISO()}.json`)
    expect(anchor.getAttribute('href')).toBe('blob:backup-url')
    expect(downloadedBlob).toBeInstanceOf(Blob)
    expect(downloadedBlob?.type).toBe('application/json')

    const text = await readBlob(downloadedBlob as Blob)
    const backup = JSON.parse(text)
    expect(backup.app).toBe('beauty-calendar')
    expect(backup.version).toBe(SCHEMA_VERSION)
    expect(Number.isNaN(Date.parse(backup.exportedAt))).toBe(false)
    expect(backup.entries).toEqual(entries)
    expect(backup.dayColors).toEqual(seeded.dayColors)
    expect(backup.pinnedTitles).toEqual(['Маникюр'])
  })

  it('на пустом календаре всё равно создаёт корректный файл', async () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const user = userEvent.setup()
    render(<App />)

    await user.click(
      screen.getByRole('button', { name: 'Сохранить копию в файл' }),
    )

    expect(downloadedBlob).toBeInstanceOf(Blob)
    const text = await readBlob(downloadedBlob as Blob)
    const backup = JSON.parse(text)
    expect(backup.app).toBe('beauty-calendar')
    expect(backup.version).toBe(SCHEMA_VERSION)
    expect(backup.entries).toEqual([])
    expect(backup.dayColors).toEqual({})
    expect('pinnedTitles' in backup).toBe(false)
    // Файл читаемый: с отступами и переводом строки.
    expect(text).toContain('\n  "entries": []')
    expect(text.endsWith('\n')).toBe(true)
  })
})
