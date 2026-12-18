import { useId } from 'react'
import type { CalendarState, Entry } from '../storage/store'
import { formatDayTitle } from '../lib/date'
import { entriesForDay, sortByTime } from './dayEntries'
import { EntryList } from './EntryList'
import { InstallGuide } from './InstallGuide'
import { RestoreBackup } from './RestoreBackup'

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
  /** Сохранение резервной копии в файл; без обработчика кнопки сохранения нет. */
  onBackup?: () => void
  /** Применение копии, прочитанной из файла; без обработчика блока копии нет. */
  onRestore?: (state: CalendarState) => void
}

/** Главный экран: список процедур на сегодняшний день (SPEC 3.1). */
export function TodayScreen({
  date,
  entries,
  onAdd,
  onEdit,
  onToggle,
  onBackup,
  onRestore,
}: TodayScreenProps) {
  const dayEntries = sortByTime(entriesForDay(entries, date))
  const backupTitleId = useId()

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

      <InstallGuide />

      {onBackup || onRestore ? (
        <section className="backup" aria-labelledby={backupTitleId}>
          <h2 className="backup-title" id={backupTitleId}>
            Резервная копия
          </h2>
          <p className="backup-hint">
            Файл .json со всеми записями, цветами дней и закреплёнными
            названиями. Его можно сохранить в «Файлы» или Drive и восстановить
            на другом телефоне.
          </p>
          {onBackup ? (
            <button
              type="button"
              className="button button--ghost button--wide"
              onClick={onBackup}
            >
              Сохранить копию в файл
            </button>
          ) : null}
          {onRestore ? <RestoreBackup onRestore={onRestore} /> : null}
        </section>
      ) : null}
    </section>
  )
}
