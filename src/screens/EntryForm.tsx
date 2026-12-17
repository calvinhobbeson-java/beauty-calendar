import { useId, useState, type FormEvent } from 'react'
import type { Entry } from '../storage/store'
import type { EntryDraft, SeriesScope } from '../storage/state'
import { formatDayTitle } from '../lib/date'
import { validateRepeat, type RepeatUnit } from '../lib/repeat'
import { suggestTitles } from '../lib/titleSuggestions'

interface EntryFormProps {
  /** Дата дня, к которому относится запись. */
  date: string
  /** Если передана — форма работает в режиме правки. */
  entry?: Entry
  /** Названия из прошлых записей: подсказки при вводе (SPEC 3.10). */
  knownTitles?: readonly string[]
  /** Закреплённые частые названия: всегда первые в подсказках (SPEC 3.10). */
  pinnedTitles?: readonly string[]
  /** Переключает закрепление названия; без обработчика панели закрепления нет. */
  onTogglePin?: (title: string) => void
  /**
   * Сколько записей в серии, включая эту (SPEC 3.12). Если больше одной,
   * форма спрашивает: изменить/удалить только эту дату или всю серию.
   */
  seriesCount?: number
  /** Область 'series' передаётся вторым аргументом, если выбрана вся серия. */
  onSave: (draft: EntryDraft, scope?: SeriesScope) => void
  onCancel: () => void
  /** Если передан, в режиме правки появляется удаление с подтверждением. */
  onDelete?: (entry: Entry, scope?: SeriesScope) => void
}

/** Форма создания и редактирования записи (SPEC 3.2, 3.3). */
export function EntryForm({
  date,
  entry,
  knownTitles,
  pinnedTitles,
  onTogglePin,
  seriesCount,
  onSave,
  onCancel,
  onDelete,
}: EntryFormProps) {
  const [title, setTitle] = useState(entry?.title ?? '')
  const [time, setTime] = useState(entry?.time ?? '')
  const [note, setNote] = useState(entry?.note ?? '')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [pinsOpen, setPinsOpen] = useState(false)
  const [repeatOn, setRepeatOn] = useState(false)
  const [repeatEvery, setRepeatEvery] = useState('1')
  const [repeatUnit, setRepeatUnit] = useState<RepeatUnit>('days')
  const [repeatUntil, setRepeatUntil] = useState('')
  const [scope, setScope] = useState<SeriesScope>('one')

  const titleId = useId()
  const timeId = useId()
  const noteId = useId()
  const hintId = useId()
  const pinPanelId = useId()
  const repeatEveryId = useId()
  const repeatUnitId = useId()
  const repeatUntilId = useId()
  const seriesHintId = useId()

  // Повтор настраивается только при создании записи (SPEC 3.11).
  const showRepeat = !entry && repeatOn
  const repeatError = showRepeat
    ? validateRepeat(
        {
          every: repeatEvery.trim() === '' ? Number.NaN : Number(repeatEvery),
          unit: repeatUnit,
          until: repeatUntil,
        },
        date,
      )
    : null
  const canSave = title.trim().length > 0 && repeatError === null
  // Серия из одной даты ничем не отличается от одиночной записи — не спрашиваем.
  const seriesCountValue = seriesCount ?? 0
  const inSeries = Boolean(entry) && seriesCountValue > 1
  const seriesChosen = inSeries && scope === 'series'
  const pinned = pinnedTitles ?? []
  const hints = knownTitles
    ? suggestTitles(knownTitles, title, undefined, pinned)
    : []

  const panelTitles: string[] = []
  for (const known of knownTitles ?? []) {
    if (!panelTitles.includes(known)) panelTitles.push(known)
  }
  for (const item of pinned) {
    if (!panelTitles.includes(item)) panelTitles.push(item)
  }
  const canManagePins = Boolean(onTogglePin) && panelTitles.length > 0

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave) return

    const draft: EntryDraft = { date, title: title.trim() }
    if (time) draft.time = time
    if (note.trim()) draft.note = note.trim()
    if (showRepeat && repeatError === null) {
      draft.repeat = {
        every: Number(repeatEvery),
        unit: repeatUnit,
        until: repeatUntil,
      }
    }
    if (seriesChosen) {
      onSave(draft, 'series')
    } else {
      onSave(draft)
    }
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
                      className={
                        pinned.includes(hint)
                          ? 'suggestion suggestion--pinned'
                          : 'suggestion'
                      }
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

            {canManagePins ? (
              <div className="pin-manager">
                <button
                  type="button"
                  className="pin-manager-toggle"
                  aria-expanded={pinsOpen}
                  aria-controls={pinPanelId}
                  onClick={() => setPinsOpen((open) => !open)}
                >
                  <span aria-hidden="true">📌</span> Частые названия
                </button>

                {pinsOpen ? (
                  <div className="pin-panel" id={pinPanelId}>
                    <p className="field-hint">
                      Закреплённые названия всегда показываются первыми в
                      подсказках.
                    </p>
                    <ul className="pin-list" aria-label="Частые названия">
                      {panelTitles.map((item) => {
                        const isPinned = pinned.includes(item)
                        return (
                          <li key={item}>
                            <button
                              type="button"
                              className={
                                isPinned
                                  ? 'pin-item pin-item--pinned'
                                  : 'pin-item'
                              }
                              aria-pressed={isPinned}
                              aria-label={`${isPinned ? 'Открепить' : 'Закрепить'} «${item}»`}
                              onClick={() => onTogglePin?.(item)}
                            >
                              <span className="pin-item-mark" aria-hidden="true">
                                {isPinned ? '✓' : '+'}
                              </span>
                              <span className="pin-item-title">{item}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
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

          {inSeries ? (
            <fieldset className="series-scope">
              <legend className="series-scope-legend">
                Записей в серии: {seriesCountValue}. Что изменить?
              </legend>
              <div className="series-option">
                <label className="series-option-label">
                  <input
                    type="radio"
                    name={`${titleId}-scope`}
                    value="one"
                    checked={scope === 'one'}
                    aria-describedby={`${seriesHintId}-one`}
                    onChange={() => setScope('one')}
                  />
                  <span>Только эту дату</span>
                </label>
                <p className="series-option-hint" id={`${seriesHintId}-one`}>
                  Остальные даты серии не изменятся
                </p>
              </div>
              <div className="series-option">
                <label className="series-option-label">
                  <input
                    type="radio"
                    name={`${titleId}-scope`}
                    value="series"
                    checked={scope === 'series'}
                    aria-describedby={`${seriesHintId}-series`}
                    onChange={() => setScope('series')}
                  />
                  <span>Всю серию</span>
                </label>
                <p className="series-option-hint" id={`${seriesHintId}-series`}>
                  Название, время и заметка изменятся на всех датах
                </p>
              </div>
            </fieldset>
          ) : null}

          {!entry ? (
            <div className="field repeat-field">
              <label className="repeat-toggle">
                <input
                  type="checkbox"
                  checked={repeatOn}
                  onChange={(event) => setRepeatOn(event.target.checked)}
                />
                <span>Повторять</span>
              </label>

              {showRepeat ? (
                <>
                  <div className="repeat-row">
                    <div className="repeat-part">
                      <label className="field-label" htmlFor={repeatEveryId}>
                        Каждые
                      </label>
                      <input
                        id={repeatEveryId}
                        className="input"
                        type="number"
                        min={1}
                        step={1}
                        inputMode="numeric"
                        value={repeatEvery}
                        onChange={(event) => setRepeatEvery(event.target.value)}
                      />
                    </div>
                    <div className="repeat-part">
                      <label className="field-label" htmlFor={repeatUnitId}>
                        Единица повтора
                      </label>
                      <select
                        id={repeatUnitId}
                        className="input"
                        value={repeatUnit}
                        onChange={(event) =>
                          setRepeatUnit(event.target.value as RepeatUnit)
                        }
                      >
                        <option value="days">дней</option>
                        <option value="weeks">недель</option>
                      </select>
                    </div>
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor={repeatUntilId}>
                      Повторять до
                    </label>
                    <input
                      id={repeatUntilId}
                      className="input"
                      type="date"
                      value={repeatUntil}
                      onChange={(event) => setRepeatUntil(event.target.value)}
                    />
                  </div>

                  {repeatError ? (
                    <p className="field-hint field-hint--error" role="alert">
                      {repeatError}
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : null}

          {confirmingDelete && entry ? (
            <div className="confirm">
              <p className="confirm-text">
                {seriesChosen
                  ? `Удалить всю серию «${entry.title}»?`
                  : `Удалить «${entry.title}»?`}
              </p>
              {seriesChosen ? (
                <p className="field-hint">
                  Будут удалены все записи серии. Их можно вернуть кнопкой
                  «Вернуть» сразу после удаления.
                </p>
              ) : null}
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
                  onClick={() =>
                    seriesChosen ? onDelete?.(entry, 'series') : onDelete?.(entry)
                  }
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
