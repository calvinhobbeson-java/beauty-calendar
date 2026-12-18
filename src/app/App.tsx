import { useCallback, useMemo, useState } from 'react'
import { createStore, type CalendarState, type Entry } from '../storage/store'
import { backupFilename, buildBackup, serializeBackup } from '../storage/backup'
import { downloadTextFile } from '../storage/download'
import {
  addEntry,
  clearDayColor,
  pinTitle,
  removeEntry,
  removeEntrySeries,
  restoreEntry,
  seriesSize,
  setDayColor,
  toggleDone,
  unpinTitle,
  updateEntry,
  updateEntrySeries,
  type EntryDraft,
  type SeriesScope,
} from '../storage/state'
import { todayISO } from '../lib/date'
import { monthFromISO, shiftMonth } from '../lib/month'
import { titleHistory } from '../lib/titleSuggestions'
import { DEFAULT_SCREEN, SCREENS, type Screen } from './navigation'
import { DaySheet } from '../screens/DaySheet'
import { EntryForm } from '../screens/EntryForm'
import { MonthScreen } from '../screens/MonthScreen'
import { TodayScreen } from '../screens/TodayScreen'
import { UndoToast } from '../ui/UndoToast'

interface FormState {
  date: string
  entry?: Entry
}

/** Каркас приложения: данные, экраны и нижние вкладки. */
export function App() {
  const [screen, setScreen] = useState<Screen>(DEFAULT_SCREEN)
  const store = useMemo(() => createStore(window.localStorage), [])
  const [initialLoad] = useState(() => store.load())
  const [state, setState] = useState(initialLoad.state)
  const [loadWarning, setLoadWarning] = useState<string | null>(
    initialLoad.warning,
  )
  const [form, setForm] = useState<FormState | null>(null)
  // Удалённые записи ждут «Вернуть»: одна запись или вся серия целиком.
  const [deleted, setDeleted] = useState<Entry[] | null>(null)
  const [month, setMonth] = useState(() => monthFromISO(todayISO()))
  const [dayDate, setDayDate] = useState<string | null>(null)
  const today = todayISO()
  const knownTitles = useMemo(() => titleHistory(state.entries), [state.entries])

  function persist(next: typeof state) {
    setState(next)
    store.save(next)
  }

  function handleSave(draft: EntryDraft, scope?: SeriesScope) {
    const next = form?.entry
      ? scope === 'series'
        ? updateEntrySeries(state, form.entry.id, draft)
        : updateEntry(state, form.entry.id, draft)
      : addEntry(state, draft)

    persist(next)
    setForm(null)
  }

  function handleDelete(entry: Entry, scope?: SeriesScope) {
    if (scope === 'series' && entry.seriesId) {
      const removed = state.entries.filter(
        (item) => item.seriesId === entry.seriesId,
      )
      persist(removeEntrySeries(state, entry.id))
      setDeleted(removed)
    } else {
      persist(removeEntry(state, entry.id))
      setDeleted([entry])
    }
    setForm(null)
  }

  function handleUndo() {
    if (!deleted) return
    const restored = deleted.reduce(
      (current, entry) => restoreEntry(current, entry),
      state,
    )
    persist(restored)
    setDeleted(null)
  }

  const dismissUndo = useCallback(() => setDeleted(null), [])

  function handleTogglePin(title: string) {
    const pinned = (state.pinnedTitles ?? []).includes(title)
    persist(pinned ? unpinTitle(state, title) : pinTitle(state, title))
  }

  function handleBackup() {
    const now = new Date()
    downloadTextFile(
      backupFilename(now),
      serializeBackup(buildBackup(state, now)),
      'application/json',
    )
  }

  function handleRestore(next: CalendarState) {
    persist(next)
    setLoadWarning(null)
    setDeleted(null)
    setForm(null)
    setDayDate(null)
  }

  return (
    <div className="app">
      <main className="app-main">
        {loadWarning ? (
          <p className="app-warning" role="alert">
            {loadWarning}
          </p>
        ) : null}
        {screen === 'today' ? (
          <TodayScreen
            date={today}
            entries={state.entries}
            onAdd={() => setForm({ date: today })}
            onEdit={(entry) => setForm({ date: entry.date, entry })}
            onToggle={(entry) => persist(toggleDone(state, entry.id))}
            onBackup={handleBackup}
            onRestore={handleRestore}
          />
        ) : (
          <MonthScreen
            today={today}
            month={month}
            entries={state.entries}
            dayColors={state.dayColors}
            onPrevMonth={() => setMonth((current) => shiftMonth(current, -1))}
            onNextMonth={() => setMonth((current) => shiftMonth(current, 1))}
            onOpenDay={(date) => setDayDate(date)}
          />
        )}
      </main>

      <nav className="tabbar" aria-label="Экраны">
        {SCREENS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="tab"
            aria-current={screen === item.id ? 'page' : undefined}
            onClick={() => setScreen(item.id)}
          >
            <span className="tab-icon" aria-hidden="true">
              {item.id === 'today' ? '🌸' : '🗓️'}
            </span>
            <span className="tab-label">{item.label}</span>
          </button>
        ))}
      </nav>

      {form ? (
        <EntryForm
          date={form.date}
          entry={form.entry}
          knownTitles={knownTitles}
          pinnedTitles={state.pinnedTitles ?? []}
          onTogglePin={handleTogglePin}
          seriesCount={
            form.entry?.seriesId
              ? seriesSize(state, form.entry.seriesId)
              : undefined
          }
          onSave={handleSave}
          onCancel={() => setForm(null)}
          onDelete={handleDelete}
        />
      ) : null}

      {/* Пока открыта форма, шторку дня прячем: на экране всегда один диалог,
          а после сохранения возвращаемся в тот же день. */}
      {dayDate && !form ? (
        <DaySheet
          date={dayDate}
          entries={state.entries}
          colorId={state.dayColors[dayDate]}
          onPickColor={(colorId) => persist(setDayColor(state, dayDate, colorId))}
          onClearColor={() => persist(clearDayColor(state, dayDate))}
          onAdd={() => setForm({ date: dayDate })}
          onEdit={(entry) => setForm({ date: entry.date, entry })}
          onToggle={(entry) => persist(toggleDone(state, entry.id))}
          onClose={() => setDayDate(null)}
        />
      ) : null}

      {deleted ? (
        <UndoToast
          message={
            deleted.length > 1
              ? `Удалено: ${deleted[0]?.title ?? ''} — вся серия`
              : `Удалено: ${deleted[0]?.title ?? ''}`
          }
          onUndo={handleUndo}
          onDismiss={dismissUndo}
        />
      ) : null}
    </div>
  )
}
