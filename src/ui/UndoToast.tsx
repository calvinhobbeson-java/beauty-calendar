import { useEffect } from 'react'

interface UndoToastProps {
  message: string
  onUndo: () => void
  onDismiss: () => void
  /** Через сколько миллисекунд уведомление убирается само. */
  timeoutMs?: number
}

/** Уведомление «удалено» с возможностью вернуть запись (SPEC 3.3). */
export function UndoToast({
  message,
  onUndo,
  onDismiss,
  timeoutMs = 8000,
}: UndoToastProps) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, timeoutMs)
    return () => clearTimeout(timer)
  }, [onDismiss, timeoutMs])

  return (
    <div className="toast" role="status">
      <span className="toast-text">{message}</span>
      <button type="button" className="toast-action" onClick={onUndo}>
        Вернуть
      </button>
    </div>
  )
}
