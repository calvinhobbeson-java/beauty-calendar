import { formatDayTitle } from '../lib/date'
import { datesWithEntries } from '../lib/entryDates'
import {
  buildMonthWeeks,
  formatMonthTitle,
  WEEKDAYS_SHORT,
  type MonthRef,
} from '../lib/month'
import type { DayColors, Entry } from '../storage/store'
import { findDayColor } from '../ui/tokens'

interface MonthScreenProps {
  /** Сегодняшняя дата YYYY-MM-DD — отмечается отдельно. */
  today: string
  /** Какой месяц открыт. */
  month: MonthRef
  /** Все записи: дни с ними получают точку под числом (SPEC 3.8). */
  entries?: readonly Entry[]
  /** Выбранные цвета дней: дата → идентификатор цвета (SPEC 3.7). */
  dayColors?: DayColors
  /** Листание назад; без обработчика стрелки не показываются. */
  onPrevMonth?: () => void
  /** Листание вперёд; без обработчика стрелки не показываются. */
  onNextMonth?: () => void
  /** Тап по числу открывает день; без обработчика клетки не нажимаются. */
  onOpenDay?: (date: string) => void
}

/** Экран «Месяц»: сетка дней, заголовок и листание (SPEC 3.6). */
export function MonthScreen({
  today,
  month,
  entries,
  dayColors,
  onPrevMonth,
  onNextMonth,
  onOpenDay,
}: MonthScreenProps) {
  const title = formatMonthTitle(month)
  const weeks = buildMonthWeeks(month, today)
  const markedDates = datesWithEntries(entries ?? [])

  return (
    <section className="screen">
      <header className="month-header">
        {onPrevMonth ? (
          <button
            type="button"
            className="month-nav"
            aria-label="Предыдущий месяц"
            onClick={onPrevMonth}
          >
            ‹
          </button>
        ) : null}

        <div className="month-heading">
          <h1 className="app-title">{title}</h1>
          <p className="app-subtitle">Календарь с подсветкой дней</p>
        </div>

        {onNextMonth ? (
          <button
            type="button"
            className="month-nav"
            aria-label="Следующий месяц"
            onClick={onNextMonth}
          >
            ›
          </button>
        ) : null}
      </header>

      <div className="month-grid" role="grid" aria-label={title}>
        <div className="month-week" role="row">
          {WEEKDAYS_SHORT.map((label) => (
            <span key={label} role="columnheader" className="month-weekday">
              {label}
            </span>
          ))}
        </div>

        {weeks.map((week, weekIndex) => (
          <div className="month-week" role="row" key={weekIndex}>
            {week.map((cell, cellIndex) => {
              if (!cell) {
                return (
                  <div
                    key={`empty-${weekIndex}-${cellIndex}`}
                    role="gridcell"
                    className="month-day is-empty"
                    aria-hidden="true"
                  />
                )
              }

              const color = findDayColor(dayColors?.[cell.date] ?? '')
              const hasEntries = markedDates.has(cell.date)

              const labelParts = [formatDayTitle(cell.date)]
              if (color) labelParts.push(`цвет «${color.name}»`)
              if (hasEntries) labelParts.push('есть записи')

              const className = ['month-day']
              if (cell.isToday) className.push('is-today')
              if (color) className.push('is-colored')
              if (onOpenDay) className.push('is-tappable')

              return (
                <div
                  key={cell.date}
                  role="gridcell"
                  className={className.join(' ')}
                  aria-label={labelParts.join(', ')}
                  aria-current={cell.isToday ? 'date' : undefined}
                  style={color ? { background: color.hex } : undefined}
                  tabIndex={onOpenDay ? 0 : undefined}
                  onClick={onOpenDay ? () => onOpenDay(cell.date) : undefined}
                  onKeyDown={
                    onOpenDay
                      ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            onOpenDay(cell.date)
                          }
                        }
                      : undefined
                  }
                >
                  <span className="month-day-number">{cell.day}</span>
                  {/* Заливка дня уже отличает его от пустого — точка остаётся дню без цвета. */}
                  {hasEntries && !color ? (
                    <span className="month-day-dot" aria-hidden="true" />
                  ) : null}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </section>
  )
}
