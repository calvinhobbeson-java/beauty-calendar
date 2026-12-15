// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { UndoToast } from './UndoToast'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('уведомление об удалении (SPEC 3.3)', () => {
  it('показывает, что удалено, и предлагает вернуть', () => {
    render(<UndoToast message="Удалено: Маникюр" onUndo={vi.fn()} onDismiss={vi.fn()} />)
    expect(screen.getByText('Удалено: Маникюр')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Вернуть' })).toBeTruthy()
  })

  it('по кнопке «Вернуть» отдаёт управление приложению', async () => {
    const user = userEvent.setup()
    const onUndo = vi.fn()
    render(<UndoToast message="Удалено: Маникюр" onUndo={onUndo} onDismiss={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Вернуть' }))

    expect(onUndo).toHaveBeenCalledTimes(1)
  })

  it('сам убирается через 8 секунд', () => {
    vi.useFakeTimers()
    const onDismiss = vi.fn()
    render(<UndoToast message="Удалено: Маникюр" onUndo={vi.fn()} onDismiss={onDismiss} />)

    act(() => {
      vi.advanceTimersByTime(7900)
    })
    expect(onDismiss).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
