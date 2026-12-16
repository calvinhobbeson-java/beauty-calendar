import { formatDayTitle } from '../lib/date'
import {
  buildMonthWeeks,
  formatMonthTitle,
  WEEKDAYS_SHORT,
  type MonthRef,
} from '../lib/month'

interface MonthScreenProps {
  /** Сегодняшняя дата YYYY-MM-DD — отмечается отдельно. */
  today: string
  /** Какой месяц открыт. */
  month: MonthRef
  /** Листание назад; без обработчика стрелки не показываются. */
  onPrevMonth?: () => void
  /** Листание вперёд; без обработчика стрелки не показываются. */
  onNextMonth?: () => void
}

/** Экран «Месяц»: сетка дней, заголовок и листание (SPEC 3.6). */
export function MonthScreen({
  today,
  month,
  onPrevMonth,
  onNextMonth,
}: MonthScreenProps) {
  const title = formatMonthTitle(month)
  const weeks = buildMonthWeeks(month, today)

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
            {week.map((cell, cellIndex) =>
              cell ? (
                <div
                  key={cell.date}
                  role="gridcell"
                  className={cell.isToday ? 'month-day is-today' : 'month-day'}
                  aria-label={formatDayTitle(cell.date)}
                  aria-current={cell.isToday ? 'date' : undefined}
                >
                  <span className="month-day-number">{cell.day}</span>
                </div>
              ) : (
                <div
                  key={`empty-${weekIndex}-${cellIndex}`}
                  role="gridcell"
                  className="month-day is-empty"
                  aria-hidden="true"
                />
              ),
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
