import { useId } from 'react'
import { formatDayTitle } from '../lib/date'
import { DAY_COLORS, findDayColor } from '../ui/tokens'

interface DaySheetProps {
  /** Дата открытого дня YYYY-MM-DD. */
  date: string
  /** Выбранный цвет дня, если он есть. */
  colorId?: string
  onPickColor?: (colorId: string) => void
  onClearColor?: () => void
  onClose: () => void
}

/** Шторка дня: цвет из палитры 12 оттенков (SPEC 3.7). */
export function DaySheet({
  date,
  colorId,
  onPickColor,
  onClearColor,
  onClose,
}: DaySheetProps) {
  const titleId = useId()
  const selected = colorId ? findDayColor(colorId) : undefined

  return (
    <div className="sheet-backdrop">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="day-sheet">
          <header className="app-header">
            <h2 className="sheet-title" id={titleId}>
              {formatDayTitle(date)}
            </h2>
            <p className="app-subtitle">Цвет дня</p>
          </header>

          <div className="field">
            <span className="field-label">Палитра</span>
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

          <div className="form-actions">
            <button type="button" className="button" onClick={onClose}>
              Готово
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
