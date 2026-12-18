import { useRef, useState, type ChangeEvent } from 'react'
import type { CalendarState } from '../storage/store'
import { parseBackup } from '../storage/restore'

interface RestoreBackupProps {
  onRestore: (state: CalendarState) => void
}

interface PendingRestore {
  state: CalendarState
  filename: string
}

function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('read error'))
    reader.readAsText(file)
  })
}

/** Кнопка «Восстановить из файла» с проверкой копии и подтверждением замены. */
export function RestoreBackup({ onRestore }: RestoreBackupProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<PendingRestore | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [restored, setRestored] = useState(false)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    // Сброс позволяет выбрать тот же файл ещё раз после ошибки или отмены.
    input.value = ''
    if (!file) return

    setRestored(false)
    setError(null)

    let text: string
    try {
      text = await readFileText(file)
    } catch {
      setPending(null)
      setError('Не удалось прочитать файл. Попробуйте выбрать его ещё раз.')
      return
    }

    const outcome = parseBackup(text)
    if (!outcome.ok) {
      setPending(null)
      setError(outcome.error)
      return
    }

    setPending({ state: outcome.state, filename: file.name })
  }

  function handleConfirm() {
    if (!pending) return
    onRestore(pending.state)
    setPending(null)
    setError(null)
    setRestored(true)
  }

  function handleCancel() {
    setPending(null)
    setError(null)
  }

  return (
    <>
      <button
        type="button"
        className="button button--ghost button--wide"
        onClick={() => inputRef.current?.click()}
      >
        Восстановить из файла
      </button>
      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept=".json,application/json"
        aria-label="Файл резервной копии"
        onChange={handleFileChange}
      />

      {error ? (
        <p className="field-hint field-hint--error" role="alert">
          {error}
        </p>
      ) : null}

      {pending ? (
        <div
          className="confirm"
          role="group"
          aria-label="Подтверждение восстановления"
        >
          <p className="confirm-text">Заменить текущие данные?</p>
          <p className="field-hint">
            Все текущие записи, цвета дней и закреплённые названия будут
            заменены данными из файла «{pending.filename}». При необходимости
            сначала сохраните копию текущего календаря.
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="button button--ghost"
              onClick={handleCancel}
            >
              Отмена
            </button>
            <button
              type="button"
              className="button button--danger"
              onClick={handleConfirm}
            >
              Восстановить
            </button>
          </div>
        </div>
      ) : null}

      {restored ? (
        <p className="restore-status" role="status">
          Календарь восстановлен из копии.
        </p>
      ) : null}
    </>
  )
}
