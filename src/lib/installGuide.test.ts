import { describe, expect, it } from 'vitest'
import { INSTALL_ART_KEYS, INSTALL_GUIDES } from './installGuide'

describe('инструкция по установке (SPEC 3.15)', () => {
  it('даёт отдельную короткую инструкцию для iPhone и Android', () => {
    expect(INSTALL_GUIDES.map((guide) => guide.id)).toEqual([
      'iphone',
      'android',
    ])

    const [iphone, android] = INSTALL_GUIDES
    expect(iphone.title).toMatch(/iPhone/)
    expect(iphone.title).toMatch(/Safari/)
    expect(android.title).toMatch(/Android/)
    expect(android.title).toMatch(/Chrome/)
    expect(android.title).toMatch(/Samsung Internet/)

    for (const guide of INSTALL_GUIDES) {
      expect(guide.steps.length).toBeGreaterThanOrEqual(3)
      expect(guide.steps.length).toBeLessThanOrEqual(5)
    }
  })

  it('для iPhone описывает путь «Поделиться» → «На экран „Домой“» → «Добавить»', () => {
    const text = JSON.stringify(INSTALL_GUIDES[0])

    expect(text).toContain('Поделиться')
    expect(text).toContain('На экран «Домой»')
    expect(text).toContain('Добавить')
  })

  it('для Android описывает меню → «Установить приложение» → подтверждение', () => {
    const text = JSON.stringify(INSTALL_GUIDES[1])

    expect(text).toContain('Установить приложение')
    expect(text).toContain('Добавить на главный экран')
    expect(text).toContain('Установить')
  })

  it('у каждого шага есть своя картинка, все тексты заполнены, сетевых ссылок нет', () => {
    const arts = INSTALL_GUIDES.flatMap((guide) =>
      guide.steps.map((step) => step.art),
    )
    const steps = INSTALL_GUIDES.flatMap((guide) => guide.steps)

    expect(arts).toHaveLength(steps.length)
    for (const art of arts) {
      expect(INSTALL_ART_KEYS).toContain(art)
    }
    expect(new Set(arts).size).toBe(arts.length)
    expect(JSON.stringify(INSTALL_GUIDES)).not.toMatch(/https?:\/\//)

    for (const guide of INSTALL_GUIDES) {
      expect(guide.note.trim().length).toBeGreaterThan(0)
      for (const step of guide.steps) {
        expect(step.title.trim().length).toBeGreaterThan(0)
        expect(step.text.trim().length).toBeGreaterThan(0)
      }
    }
  })
})
