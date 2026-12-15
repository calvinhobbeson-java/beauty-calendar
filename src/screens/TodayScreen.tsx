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
  /** Галочка «сделано»; без обработчика отметки не показываются. */
  onToggle?: (entry: Entry) => void
}

function EntryCheck({
  entry,
  onToggle,
}: {
  entry: Entry
  onToggle?: (entry: Entry) => void
}) {
  if (!onToggle) {
    if (!entry.done) return null
    return (
      <span className="entry-check is-checked" aria-label="Сделано">
        ✓
      </span>
    )
  }

  return (
    <button
      type="button"
      className={entry.done ? 'entry-check is-checked' : 'entry-check'}
      aria-label={entry.done ? 'Сделано' : 'Отметить как сделанное'}
      aria-pressed={entry.done}
      onClick={() => onToggle(entry)}
    >
      {entry.done ? '✓' : null}
    </button>
  )
}

function EntryRow({
  entry,
  onEdit,
  onToggle,
}: {
  entry: Entry
  onEdit?: (entry: Entry) => void
  onToggle?: (entry: Entry) => void
}) {
  const content = (
    <>
      <span className="entry-time">{entry.time ?? ''}</span>
      <span className="entry-body">
        <span className="entry-title">{entry.title}</span>
        {entry.note ? <span className="entry-note">{entry.note}</span> : null}
      </span>
    </>
  )

  return (
    <div className="entry">
      <EntryCheck entry={entry} onToggle={onToggle} />
      {onEdit ? (
        <button
          type="button"
          className="entry-main entry--actionable"
          onClick={() => onEdit(entry)}
        >
          {content}
        </button>
      ) : (
        <div className="entry-main">{content}</div>
      )}
    </div>
  )
}

/** Главный экран: список процедур на сегодняшний день (SPEC 3.1). */
export function TodayScreen({
  date,
  entries,
  onAdd,
  onEdit,
  onToggle,
}: TodayScreenProps) {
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
              <EntryRow entry={entry} onEdit={onEdit} onToggle={onToggle} />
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
