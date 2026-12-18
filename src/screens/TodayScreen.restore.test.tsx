// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodayScreen } from './TodayScreen'
import { buildBackup, serializeBackup } from '../storage/backup'
import {
  SCHEMA_VERSION,
  type CalendarState,
  type Entry,
} from '../storage/store'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const entry: Entry = {
  id: 'e1',
  date: '2026-12-17',
  time: '14:30',
  title: 'Маникюр',
  note: 'к Оле',
  done: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
}

const backupState: CalendarState = {
  version: SCHEMA_VERSION,
  entries: [entry],
  dayColors: { '2026-12-17': 'lavender' },
  pinnedTitles: ['Маникюр'],
}

function backupText(): string {
  return serializeBackup(
    buildBackup(backupState, new Date('2026-12-17T10:20:30.000Z')),
  )
}

function backupFile(text: string, name = 'backup.json'): File {
  return new File([text], name, { type: 'application/json' })
}

function fileInput(): HTMLInputElement {
  return screen.getByLabelText('Файл резервной копии') as HTMLInputElement
}

describe('восстановление копии на экране «Сегодня» (SPEC 3.13)', () => {
  it('показывает кнопку «Восстановить из файла» только с обработчиком', () => {
    const { unmount } = render(
      <TodayScreen date="2026-12-17" entries={[]} onRestore={vi.fn()} />,
    )
    expect(
      screen.getByRole('button', { name: 'Восстановить из файла' }),
    ).toBeTruthy()
    unmount()

    render(<TodayScreen date="2026-12-17" entries={[]} onBackup={vi.fn()} />)
    expect(
      screen.queryByRole('button', { name: 'Восстановить из файла' }),
    ).toBeNull()
  })

  it('по кнопке открывает выбор файла', async () => {
    const user = userEvent.setup()
    render(<TodayScreen date="2026-12-17" entries={[]} onRestore={vi.fn()} />)
    const input = fileInput()
    const click = vi.spyOn(input, 'click').mockImplementation(() => {})

    await user.click(
      screen.getByRole('button', { name: 'Восстановить из файла' }),
    )

    expect(click).toHaveBeenCalledTimes(1)
    expect(input.type).toBe('file')
    expect(input.accept).toContain('.json')
  })

  it('после выбора файла спрашивает подтверждение и только потом заменяет данные', async () => {
    const user = userEvent.setup()
    const onRestore = vi.fn()
    render(
      <TodayScreen date="2026-12-17" entries={[]} onRestore={onRestore} />,
    )

    await user.upload(fileInput(), backupFile(backupText()))

    expect(await screen.findByText('Заменить текущие данные?')).toBeTruthy()
    expect(
      screen.getByText(/будут заменены данными из файла «backup\.json»/i),
    ).toBeTruthy()
    expect(onRestore).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Восстановить' }))

    expect(onRestore).toHaveBeenCalledTimes(1)
    expect(onRestore.mock.calls[0][0]).toEqual(backupState)
    expect(screen.queryByText('Заменить текущие данные?')).toBeNull()
    expect(screen.getByRole('status').textContent).toBe(
      'Календарь восстановлен из копии.',
    )
  })

  it('«Отмена» в предупреждении не трогает данные', async () => {
    const user = userEvent.setup()
    const onRestore = vi.fn()
    render(
      <TodayScreen date="2026-12-17" entries={[]} onRestore={onRestore} />,
    )

    await user.upload(fileInput(), backupFile(backupText()))
    await screen.findByText('Заменить текущие данные?')
    await user.click(screen.getByRole('button', { name: 'Отмена' }))

    expect(onRestore).not.toHaveBeenCalled()
    expect(screen.queryByText('Заменить текущие данные?')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('битый файл показывает понятную ошибку и не предлагает восстановление', async () => {
    const user = userEvent.setup()
    const onRestore = vi.fn()
    render(
      <TodayScreen date="2026-12-17" entries={[]} onRestore={onRestore} />,
    )

    await user.upload(fileInput(), backupFile('{не json', 'broken.json'))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toMatch(/прочитать файл/i)
    expect(screen.queryByText('Заменить текущие данные?')).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Восстановить' }),
    ).toBeNull()
    expect(onRestore).not.toHaveBeenCalled()
  })

  it('чужой файл и копия новой версии отклоняются с понятной ошибкой', async () => {
    const user = userEvent.setup()
    const onRestore = vi.fn()
    render(
      <TodayScreen date="2026-12-17" entries={[]} onRestore={onRestore} />,
    )

    await user.upload(
      fileInput(),
      backupFile(
        JSON.stringify({ app: 'other-app', version: 1, entries: [], dayColors: {} }),
        'foreign.json',
      ),
    )
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /не файл резервной копии/i,
    )

    await user.upload(
      fileInput(),
      backupFile(
        JSON.stringify({
          app: 'beauty-calendar',
          version: SCHEMA_VERSION + 1,
          exportedAt: '2026-12-17T10:20:30.000Z',
          entries: [],
          dayColors: {},
        }),
        'future.json',
      ),
    )
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /более новой версией/i,
    )
    expect(onRestore).not.toHaveBeenCalled()
  })

  it('после ошибки корректный файл снова открывает подтверждение', async () => {
    const user = userEvent.setup()
    const onRestore = vi.fn()
    render(
      <TodayScreen date="2026-12-17" entries={[]} onRestore={onRestore} />,
    )

    await user.upload(fileInput(), backupFile('{не json', 'broken.json'))
    await screen.findByRole('alert')

    await user.upload(fileInput(), backupFile(backupText()))

    expect(await screen.findByText('Заменить текущие данные?')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
