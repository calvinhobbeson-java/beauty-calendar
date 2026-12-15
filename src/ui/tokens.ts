/**
 * Токены оформления: палитра дней из SPEC.md (приложение А).
 * Цвет — ручная метка дня, поэтому здесь только данные, без категорий.
 */

export interface DayColor {
  /** Стабильный идентификатор для хранения в записях. */
  readonly id: string
  /** Название для интерфейса, как в SPEC.md. */
  readonly name: string
  /** Заливка дня, HEX в верхнем регистре. */
  readonly hex: string
}

/** Цвет текста на заливке — тёмно-сливовый вместо чёрного. */
export const DAY_TEXT_COLOR = '#4A3A44'

export const DAY_COLORS: readonly DayColor[] = [
  { id: 'rose', name: 'Пудровая роза', hex: '#F3C6CE' },
  { id: 'marshmallow', name: 'Зефир', hex: '#F8D8C0' },
  { id: 'caramel', name: 'Крем-карамель', hex: '#EFD9BC' },
  { id: 'vanilla', name: 'Ваниль', hex: '#F5EBC8' },
  { id: 'sage', name: 'Шалфей', hex: '#CFE0CB' },
  { id: 'mint', name: 'Мятный сорбет', hex: '#C7E5DC' },
  { id: 'sky', name: 'Небо', hex: '#C9DDF0' },
  { id: 'lavender', name: 'Лаванда', hex: '#D8CDEB' },
  { id: 'lilac', name: 'Сирень', hex: '#E3D0E8' },
  { id: 'dusty-rose', name: 'Пепельная роза', hex: '#D9A8AE' },
  { id: 'mauve-grey', name: 'Тёплый лилово-серый', hex: '#D6C9CF' },
  { id: 'berry', name: 'Ягодный акцент', hex: '#C98B9B' },
] as const

export function findDayColor(id: string): DayColor | undefined {
  return DAY_COLORS.find((color) => color.id === id)
}
