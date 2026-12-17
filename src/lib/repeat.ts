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

const DAY_MS = 24 * 60 * 60 * 1000

/** Переводит YYYY-MM-DD в полночь UTC: так шаг в днях не зависит от перевода часов. */
function isoToUTC(date: string): number {
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

function utcToISO(time: number): string {
  const date = new Date(time)
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Расчёт дат серии по правилу повтора (SPEC 3.11): первая дата входит в серию,
 * дальше шаг N дней или N недель, пока дата не превысит окончание.
 * Некорректное правило или первая дата — понятная ошибка.
 */
export function seriesDates(startDate: string, rule: RepeatRule): string[] {
  if (!isValidISODate(startDate)) {
    throw new Error('Первая дата серии должна быть настоящей датой в формате ГГГГ-ММ-ДД.')
  }

  const until = rule.until.trim()
  const error = validateRepeat(
    { every: rule.every, unit: rule.unit, until },
    startDate,
  )
  if (error) throw new Error(error)

  const stepDays = rule.unit === 'weeks' ? rule.every * 7 : rule.every
  const end = isoToUTC(until)
  const dates: string[] = []
  for (let time = isoToUTC(startDate); time <= end; time += stepDays * DAY_MS) {
    dates.push(utcToISO(time))
  }
  return dates
}
