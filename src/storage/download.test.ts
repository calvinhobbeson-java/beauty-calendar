// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadTextFile } from './download'

const originalCreate = URL.createObjectURL
const originalRevoke = URL.revokeObjectURL

describe('скачивание файла копии (SPEC 3.13)', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:backup-url')
    URL.revokeObjectURL = vi.fn()
    vi.useFakeTimers()
  })

  afterEach(() => {
    URL.createObjectURL = originalCreate
    URL.revokeObjectURL = originalRevoke
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('создаёт ссылку на скачивание с именем файла и нажимает её', async () => {
    let blob: Blob | undefined
    URL.createObjectURL = vi.fn((value: Blob) => {
      blob = value
      return 'blob:backup-url'
    })
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    const content = '{"app":"beauty-calendar"}'

    downloadTextFile('beauty-calendar-2026-12-17.json', content)

    expect(blob).toBeInstanceOf(Blob)
    expect(blob?.type).toBe('application/json')
    expect(await blob?.text()).toBe(content)
    expect(clickSpy).toHaveBeenCalledTimes(1)

    const clicked = clickSpy.mock.instances[0] as unknown as HTMLAnchorElement
    expect(clicked.download).toBe('beauty-calendar-2026-12-17.json')
    expect(clicked.getAttribute('href')).toBe('blob:backup-url')
    expect(document.querySelector('a[download]')).toBeNull()
  })

  it('освобождает ссылку на файл после начала загрузки', () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    downloadTextFile('beauty-calendar-2026-12-17.json', '{}')

    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:backup-url')
  })
})
