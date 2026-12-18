// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { InstallGuide } from './InstallGuide'
import { INSTALL_GUIDES } from '../lib/installGuide'

afterEach(cleanup)

function dialog(): HTMLElement {
  return screen.getByRole('dialog')
}

describe('инструкция по установке на телефон (SPEC 3.15)', () => {
  it('сначала показывает карточку с кнопкой, а не саму инструкцию', () => {
    render(<InstallGuide />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Установка на телефон' }),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Как установить' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('по кнопке открывает окно с инструкциями для iPhone и Android', async () => {
    const user = userEvent.setup()
    render(<InstallGuide />)

    await user.click(screen.getByRole('button', { name: 'Как установить' }))

    const sheet = dialog()
    expect(sheet.getAttribute('aria-modal')).toBe('true')
    expect(
      within(sheet).getByRole('heading', {
        level: 2,
        name: 'Как установить на телефон',
      }),
    ).toBeTruthy()

    for (const guide of INSTALL_GUIDES) {
      expect(
        within(sheet).getByRole('heading', { name: guide.title }),
      ).toBeTruthy()
    }
    expect(sheet.textContent).toContain('Поделиться')
    expect(sheet.textContent).toContain('На экран «Домой»')
    expect(sheet.textContent).toContain('Установить приложение')
  })

  it('показывает каждый шаг с картинкой и текстом, без внешних изображений', async () => {
    const user = userEvent.setup()
    const { container } = render(<InstallGuide />)
    await user.click(screen.getByRole('button', { name: 'Как установить' }))

    const sheet = dialog()
    for (const guide of INSTALL_GUIDES) {
      const region = within(sheet).getByRole('region', {
        name: guide.title,
      })
      const list = within(region).getByRole('list')
      const items = within(list).getAllByRole('listitem')

      expect(items).toHaveLength(guide.steps.length)
      items.forEach((item, index) => {
        expect(item.textContent).toContain(guide.steps[index].title)
        expect(item.textContent).toContain(guide.steps[index].text)

        const art = within(item).getByRole('img')
        expect(art.tagName.toLowerCase()).toBe('svg')
        expect(art.classList.contains('install-step-art')).toBe(true)
        expect(art.getAttribute('aria-label')).toBeTruthy()
      })
    }

    expect(sheet.querySelectorAll('img')).toHaveLength(0)
    expect(container.querySelectorAll('a')).toHaveLength(0)
  })

  it('закрывается кнопкой «Закрыть»', async () => {
    const user = userEvent.setup()
    render(<InstallGuide />)
    await user.click(screen.getByRole('button', { name: 'Как установить' }))

    await user.click(within(dialog()).getByRole('button', { name: 'Закрыть' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Как установить' })).toBeTruthy()
  })

  it('напоминает, что после установки приложение работает без интернета', async () => {
    const user = userEvent.setup()
    render(<InstallGuide />)
    await user.click(screen.getByRole('button', { name: 'Как установить' }))

    expect(
      within(dialog()).getByText(/работает без интернета/i),
    ).toBeTruthy()
  })
})
