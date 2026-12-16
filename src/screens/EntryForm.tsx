import { useId, useState, type FormEvent } from 'react'
import type { Entry } from '../storage/store'
import type { EntryDraft } from '../storage/state'
import { formatDayTitle } from '../lib/date'
import { suggestTitles } from '../lib/titleSuggestions'

interface EntryFormProps {
  /** Дата дня, к которому относится запись. */
  date: string
  /** Если передана — форма работает в режиме правки. */
  entry?: Entry
  /** Названия из прошлых записей: подсказки при вводе (SPEC 3.10). */
  knownTitles?: readonly string[]
  onSave: (draft: EntryDraft) => void
  onCancel: () => void
  /** Если передан, в режиме правки появляется удаление с подтверждением. */
  onDelete?: (entry: Entry) => void
}

/** Форма создания и редактирования записи (SPEC 3.2, 3.3). */
export function EntryForm({
  date,
  entry,
  knownTitles,
  onSave,
  onCancel,
  onDelete,
}: EntryFormProps) {
  const [title, setTitle] = useState(entry?.title ?? '')
  const [time, setTime] = useState(entry?.time ?? '')
  const [note, setNote] = useState(entry?.note ?? '')
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const titleId = useId()
  const timeId = useId()
  const noteId = useId()
  const hintId = useId()

  const canSave = title.trim().length > 0
  const hints = knownTitles ? suggestTitles(knownTitles, title) : []

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave) return

    const draft: EntryDraft = { date, title: title.trim() }
    if (time) draft.time = time
    if (note.trim()) draft.note = note.trim()
    onSave(draft)
  }

  return (
    <div className="sheet-backdrop">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <form className="entry-form" onSubmit={handleSubmit}>
          <header className="app-header">
            <h2 className="sheet-title" id={titleId}>
              {entry ? 'Изменить процедуру' : 'Новая процедура'}
            </h2>
            <p className="app-subtitle">{formatDayTitle(date)}</p>
          </header>

          <div className="field">
            <label className="field-label" htmlFor={`${titleId}-title`}>
              Название
            </label>
            <input
              id={`${titleId}-title`}
              className="input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Маникюр"
              autoComplete="off"
              enterKeyHint="next"
              aria-describedby={canSave ? undefined : hintId}
            />

            {hints.length > 0 ? (
              <ul className="suggestions" aria-label="Подсказки названий">
                {hints.map((hint) => (
                  <li key={hint}>
                    <button
                      type="button"
                      className="suggestion"
                      onClick={() => setTitle(hint)}
                    >
                      {hint}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {canSave ? null : (
              <p className="field-hint" id={hintId}>
                Введите название — без него сохранить нельзя.
              </p>
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor={`${timeId}-time`}>
              Время
            </label>
            <input
              id={`${timeId}-time`}
              className="input"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor={`${noteId}-note`}>
              Заметка
            </label>
            <textarea
              id={`${noteId}-note`}
              className="input input--area"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Мастер, салон, что взять с собой"
              rows={3}
            />
          </div>

          {confirmingDelete && entry ? (
            <div className="confirm">
              <p className="confirm-text">Удалить «{entry.title}»?</p>
              <div className="form-actions">
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => setConfirmingDelete(false)}
                >
                  Оставить
                </button>
                <button
                  type="button"
                  className="button button--danger"
                  onClick={() => onDelete?.(entry)}
                >
                  Удалить
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="form-actions">
                <button type="button" className="button button--ghost" onClick={onCancel}>
                  Отмена
                </button>
                <button type="submit" className="button" disabled={!canSave}>
                  Сохранить
                </button>
              </div>

              {entry && onDelete ? (
                <button
                  type="button"
                  className="button button--danger button--wide"
                  onClick={() => setConfirmingDelete(true)}
                >
                  Удалить процедуру
                </button>
              ) : null}
            </>
          )}
        </form>
      </div>
    </div>
  )
}
