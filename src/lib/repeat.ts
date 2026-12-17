import { isValidISODate } from '../storage/store'

/** Как повторяются записи серии: каждые N дней или N недель. */
export type RepeatUnit = 'days' | 'weeks'

/** Настройка повтора из формы создания записи (SPEC 3.11). */
export interface RepeatRule {
  /** Шаг повтора: целое число не меньше 1. */
  every: number
  unit: RepeatUnit
  /** Дата окончания серии включительно: YYYY-MM-DD. */
  until: string
}

export const REPEAT_UNITS: readonly RepeatUnit[] = ['days', 'weeks']

export function isRepeatUnit(value: unknown): value is RepeatUnit {
  return value === 'days' || value === 'weeks'
}

/**
 * Проверяет настройку повтора.
 * Возвращает понятную причину на русском или null, если повтор корректен.
 */
export function validateRepeat(rule: RepeatRule, startDate: string): string | null {
  if (!Number.isInteger(rule.every) || rule.every < 1) {
    return 'Шаг повтора должен быть целым числом не меньше 1.'
  }
  if (!isRepeatUnit(rule.unit)) {
    return 'Выберите шаг повтора: дни или недели.'
  }
  if (!isValidISODate(rule.until)) {
    return 'Укажите дату окончания повтора.'
  }
  if (rule.until < startDate) {
    return 'Дата окончания повтора не может быть раньше первой даты.'
  }
  return null
}
