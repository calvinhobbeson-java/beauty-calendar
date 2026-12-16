import type { Entry } from '../storage/store'
import { formatDayTitle } from '../lib/date'
import { entriesForDay, sortByTime } from './dayEntries'
import { EntryList } from './EntryList'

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

      <EntryList
        entries={dayEntries}
        emptyTitle="На сегодня ничего не запланировано"
        emptyText="Здесь появятся процедуры с временем и заметкой, когда вы их добавите."
        onEdit={onEdit}
        onToggle={onToggle}
      />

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
