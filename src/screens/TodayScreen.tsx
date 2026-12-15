import type { Entry } from '../storage/store'
import { formatDayTitle } from '../lib/date'
import { entriesForDay, sortByTime } from './dayEntries'

interface TodayScreenProps {
  /** Дата дня в виде YYYY-MM-DD. */
  date: string
  /** Все записи календаря; экран сам оставит нужный день. */
  entries: readonly Entry[]
  /** Кнопка «+»; без обработчика не показывается. */
  onAdd?: () => void
  /** Нажатие на запись; без обработчика строки не кликабельны. */
  onEdit?: (entry: Entry) => void
}

function EntryRow({
  entry,
  onEdit,
}: {
  entry: Entry
  onEdit?: (entry: Entry) => void
}) {
  const content = (
    <>
      <span className="entry-time">{entry.time ?? ''}</span>
      <span className="entry-body">
        <span className="entry-title">{entry.title}</span>
        {entry.note ? <span className="entry-note">{entry.note}</span> : null}
      </span>
      {entry.done ? (
        <span className="entry-done" aria-label="Сделано">
          ✓
        </span>
      ) : null}
    </>
  )

  if (!onEdit) {
    return <div className="entry">{content}</div>
  }

  return (
    <button
      type="button"
      className="entry entry--actionable"
      onClick={() => onEdit(entry)}
    >
      {content}
    </button>
  )
}

/** Главный экран: список процедур на сегодняшний день (SPEC 3.1). */
export function TodayScreen({ date, entries, onAdd, onEdit }: TodayScreenProps) {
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
            <li key={entry.id} className={entry.done ? 'is-done' : undefined}>
              <EntryRow entry={entry} onEdit={onEdit} />
            </li>
          ))}
        </ul>
      )}

      {onAdd ? (
        <button
          type="button"
          className="fab"
          aria-label="Добавить процедуру"
          onClick={onAdd}
        >
          +
        </button>
      ) : null}
    </section>
  )
}
