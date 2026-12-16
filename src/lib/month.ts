/** Месяц календаря: год и номер месяца (1–12). */

export interface MonthRef {
  year: number
  /** 1 — январь, 12 — декабрь. */
  month: number
}

/** День месяца в сетке. Пустые клетки — null. */
export interface MonthDay {
  /** Локальная дата YYYY-MM-DD. */
  date: string
  day: number
  isToday: boolean
}

export type MonthWeek = readonly (MonthDay | null)[]

/** Неделя начинается с понедельника — как в привычном календаре. */
export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const

const MONTHS_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
] as const

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Месяц, к которому относится локальная дата YYYY-MM-DD. */
export function monthFromISO(isoDate: string): MonthRef {
  const [year, month] = isoDate.split('-').map(Number)
  return { year, month }
}

/** Сдвиг на delta месяцев с переходом через границу года. */
export function shiftMonth(month: MonthRef, delta: number): MonthRef {
  const index = month.year * 12 + (month.month - 1) + delta
  const year = Math.floor(index / 12)
  return { year, month: index - year * 12 + 1 }
}

/** «Декабрь 2026» — заголовок открытого месяца. */
export function formatMonthTitle(month: MonthRef): string {
  return `${MONTHS_NOMINATIVE[month.month - 1]} ${month.year}`
}

/** Сколько дней в месяце, с учётом високосного года. */
export function daysInMonth(month: MonthRef): number {
  return new Date(Date.UTC(month.year, month.month, 0)).getUTCDate()
}

/**
 * Сетка месяца по неделям.
 *
 * Первая клетка — понедельник. Даты соседних месяцев не показываем:
 * перед первым числом и после последнего — пустые клетки.
 */
export function buildMonthWeeks(
  month: MonthRef,
  today?: string,
): MonthWeek[] {
  const firstWeekday = (new Date(
    Date.UTC(month.year, month.month - 1, 1),
  ).getUTCDay() +
    6) %
    7

  const cells: (MonthDay | null)[] = Array.from(
    { length: firstWeekday },
    () => null,
  )

  const total = daysInMonth(month)
  for (let day = 1; day <= total; day += 1) {
    const date = `${month.year}-${pad(month.month)}-${pad(day)}`
    cells.push({ date, day, isToday: date === today })
  }

  while (cells.length % 7 !== 0) {
    cells.push(null)
  }

  const weeks: MonthWeek[] = []
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7))
  }
  return weeks
}
