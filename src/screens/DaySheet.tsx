import { useId } from 'react'
import { formatDayTitle } from '../lib/date'
import type { Entry } from '../storage/store'
import { DAY_COLORS, findDayColor } from '../ui/tokens'
import { entriesForDay, sortByTime } from './dayEntries'
import { EntryList } from './EntryList'

interface DaySheetProps {
  /** Дата открытого дня YYYY-MM-DD. */
  date: string
  /** Все записи календаря; шторка оставит только нужный день. */
  entries?: readonly Entry[]
  /** Выбранный цвет дня, если он есть. */
  colorId?: string
  onPickColor?: (colorId: string) => void
  onClearColor?: () => void
  /** Добавление процедуры на этот день; без обработчика кнопки нет. */
  onAdd?: () => void
  /** Нажатие на запись; без обработчика строки не кликабельны. */
  onEdit?: (entry: Entry) => void
  /** Галочка «сделано»; без обработчика отметки не показываются. */
  onToggle?: (entry: Entry) => void
  onClose: () => void
}

/**
 * Экран дня из месяца: список процедур этой даты (SPEC 3.9)
 * и цвет дня из палитры 12 оттенков (SPEC 3.7).
 */
export function DaySheet({
  date,
  entries,
  colorId,
  onPickColor,
  onClearColor,
  onAdd,
  onEdit,
  onToggle,
  onClose,
}: DaySheetProps) {
  const titleId = useId()
  const selected = colorId ? findDayColor(colorId) : undefined
  const dayEntries = sortByTime(entriesForDay(entries ?? [], date))

  return (
    <div className="sheet-backdrop">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="day-sheet">
          {/* Шапка липнет к верху: «Готово» видно и когда список прокручен. */}
          <header className="day-sheet-head">
            <div className="app-header">
              <h2 className="sheet-title" id={titleId}>
                {formatDayTitle(date)}
              </h2>
              <p className="app-subtitle">Процедуры и цвет дня</p>
            </div>
            <button
              type="button"
              className="button day-sheet-close"
              onClick={onClose}
            >
              Готово
            </button>
          </header>

          <div className="section">
            <p className="section-title">Процедуры</p>
            <EntryList
              entries={dayEntries}
              emptyTitle="На этот день ничего не запланировано"
              emptyText="Добавьте процедуру — она появится здесь и в месяце."
              onEdit={onEdit}
              onToggle={onToggle}
            />
            {onAdd ? (
              <button
                type="button"
                className="button button--ghost button--wide"
                onClick={onAdd}
              >
                Добавить процедуру
              </button>
            ) : null}
          </div>

          <div className="field">
            <span className="field-label">Цвет дня</span>
            <div className="color-grid" role="group" aria-label="Цвета дня">
              {DAY_COLORS.map((color) => {
                const isSelected = color.id === selected?.id
                return (
                  <button
                    key={color.id}
                    type="button"
                    className="color-swatch"
                    style={{ background: color.hex }}
                    title={color.name}
                    aria-label={color.name}
                    aria-pressed={isSelected}
                    onClick={() => onPickColor?.(color.id)}
                  >
                    {isSelected ? <span aria-hidden="true">✓</span> : null}
                  </button>
                )
              })}
            </div>
            <p className="field-hint">
              Цвет относится ко всему дню, а не к отдельной процедуре.
            </p>
          </div>

          {selected ? (
            <button
              type="button"
              className="button button--ghost button--wide"
              onClick={onClearColor}
            >
              Убрать цвет
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
