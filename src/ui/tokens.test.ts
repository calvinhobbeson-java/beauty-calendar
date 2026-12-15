import { describe, expect, it } from 'vitest'
import { DAY_COLORS, DAY_TEXT_COLOR } from './tokens'

/**
 * Ожидаемая палитра — дословно из SPEC.md, приложение А.
 * Менять этот список нельзя: он фиксирует согласованные с владельцем цвета.
 */
const SPEC_PALETTE = [
  { name: 'Пудровая роза', hex: '#F3C6CE' },
  { name: 'Зефир', hex: '#F8D8C0' },
  { name: 'Крем-карамель', hex: '#EFD9BC' },
  { name: 'Ваниль', hex: '#F5EBC8' },
  { name: 'Шалфей', hex: '#CFE0CB' },
  { name: 'Мятный сорбет', hex: '#C7E5DC' },
  { name: 'Небо', hex: '#C9DDF0' },
  { name: 'Лаванда', hex: '#D8CDEB' },
  { name: 'Сирень', hex: '#E3D0E8' },
  { name: 'Пепельная роза', hex: '#D9A8AE' },
  { name: 'Тёплый лилово-серый', hex: '#D6C9CF' },
  { name: 'Ягодный акцент', hex: '#C98B9B' },
] as const

describe('палитра дней', () => {
  it('содержит ровно 12 цветов', () => {
    expect(DAY_COLORS).toHaveLength(12)
  })

  it('совпадает со спецификацией по названиям и HEX, по порядку', () => {
    const actual = DAY_COLORS.map(({ name, hex }) => ({ name, hex }))
    expect(actual).toEqual(SPEC_PALETTE.map(({ name, hex }) => ({ name, hex })))
  })

  it('имеет уникальные, непустые и латинские идентификаторы', () => {
    const ids = DAY_COLORS.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(id).toMatch(/^[a-z][a-z-]*$/)
    }
  })

  it('использует валидные HEX в верхнем регистре', () => {
    for (const { hex } of DAY_COLORS) {
      expect(hex).toMatch(/^#[0-9A-F]{6}$/)
    }
  })

  it('рисует текст тёмно-сливовым — читаемым на всех 12 заливках', () => {
    expect(DAY_TEXT_COLOR).toBe('#4A3A44')
  })
})
