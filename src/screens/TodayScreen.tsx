import type { Entry } from '../storage/store'
import { formatDayTitle } from '../lib/date'
import { entriesForDay, sortByTime } from './dayEntries'

interface TodayScreenProps {
  /** Дата дня в виде YYYY-MM-DD. */
  date: string
  /** Все записи календаря; экран сам оставит нужный день. */
  entries: readonly Entry[]
}

/** Главный экран: список процедур на сегодняшний день (SPEC 3.1). */
export function TodayScreen({ date, entries }: TodayScreenProps) {
  const dayEntries = sortByTime(entriesForDay(entries, date))

  return (
    <section className="screen">
      <header className="app-header">
        <h1 className="app-title">{formatDayTitle(date)}</h1>
        <p className="app-subtitle">Процедуры на сегодня</p>
      </header>

      {dayEntries.length === 0 ? (
        <article className="card">
          <p className="card-title">На сегодня ничего не запланировано</p>
          <p className="card-text">
            Здесь появятся процедуры с временем и заметкой, когда вы их добавите.
          </p>
        </article>
      ) : (
        <ul className="entries">
          {dayEntries.map((entry) => (
            <li
              key={entry.id}
              className={entry.done ? 'entry is-done' : 'entry'}
            >
              <span className="entry-time">{entry.time ?? ''}</span>
              <div className="entry-body">
                <p className="entry-title">{entry.title}</p>
                {entry.note ? <p className="entry-note">{entry.note}</p> : null}
              </div>
              {entry.done ? (
                <span className="entry-done" aria-label="Сделано">
                  ✓
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
