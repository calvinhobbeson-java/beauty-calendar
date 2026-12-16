import type { Entry } from '../storage/store'

interface EntryListProps {
  /** Записи одного дня, уже отсортированные. */
  entries: readonly Entry[]
  /** Заголовок пустого дня. */
  emptyTitle: string
  /** Пояснение под заголовком пустого дня. */
  emptyText: string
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

/**
 * Список процедур одного дня: строки, галочки и пустое состояние.
 * Общий для «Сегодня» и для дня, открытого из месяца (SPEC 3.9).
 */
export function EntryList({
  entries,
  emptyTitle,
  emptyText,
  onEdit,
  onToggle,
}: EntryListProps) {
  if (entries.length === 0) {
    return (
      <article className="card">
        <p className="card-title">{emptyTitle}</p>
        <p className="card-text">{emptyText}</p>
      </article>
    )
  }

  return (
    <ul className="entries">
      {entries.map((entry) => (
        <li key={entry.id} className={entry.done ? 'is-done' : undefined}>
          <EntryRow entry={entry} onEdit={onEdit} onToggle={onToggle} />
        </li>
      ))}
    </ul>
  )
}
