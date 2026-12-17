// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodayScreen } from './TodayScreen'

afterEach(cleanup)

describe('сохранение копии из экрана «Сегодня» (SPEC 3.13)', () => {
  it('по кнопке «Сохранить копию в файл» вызывает сохранение', async () => {
    const user = userEvent.setup()
    const onBackup = vi.fn()
    render(
      <TodayScreen date="2026-12-17" entries={[]} onBackup={onBackup} />,
    )

    await user.click(
      screen.getByRole('button', { name: 'Сохранить копию в файл' }),
    )

    expect(onBackup).toHaveBeenCalledTimes(1)
  })

  it('без обработчика блок копии не показывается', () => {
    render(<TodayScreen date="2026-12-17" entries={[]} />)

    expect(
      screen.queryByRole('button', { name: 'Сохранить копию в файл' }),
    ).toBeNull()
  })
})
