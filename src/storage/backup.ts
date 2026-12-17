import { todayISO } from '../lib/date'
import type { CalendarState, DayColors, Entry } from './store'

/**
 * Резервная копия календаря в файл (SPEC 3.13).
 *
 * Формат — обычный JSON с версией схемы и датой создания: его можно открыть
 * глазами, сохранить в «Файлы»/Drive и позже восстановить на другом телефоне.
 */

/** Идентификатор приложения внутри файла: чужие файлы отличаем по нему. */
export const BACKUP_APP = 'beauty-calendar'

export interface BackupFile {
  app: typeof BACKUP_APP
  /** Версия схемы данных на момент копии. */
  version: number
  /** Момент создания копии в формате ISO. */
  exportedAt: string
  entries: Entry[]
  dayColors: DayColors
  /** Закреплённые названия, если они есть (как в хранилище). */
  pinnedTitles?: string[]
}

/** Имя файла с локальной датой: beauty-calendar-2026-12-17.json. */
export function backupFilename(now: Date = new Date()): string {
  return `beauty-calendar-${todayISO(now)}.json`
}

/** Собирает копию всех данных календаря; исходное состояние не меняется. */
export function buildBackup(
  state: CalendarState,
  now: Date = new Date(),
): BackupFile {
  const backup: BackupFile = {
    app: BACKUP_APP,
    version: state.version,
    exportedAt: now.toISOString(),
    entries: state.entries.map((entry) => ({ ...entry })),
    dayColors: { ...state.dayColors },
  }
  if (state.pinnedTitles && state.pinnedTitles.length > 0) {
    backup.pinnedTitles = [...state.pinnedTitles]
  }
  return backup
}

/** Читаемый JSON с отступами: файл открывается и просматривается глазами. */
export function serializeBackup(backup: BackupFile): string {
  return `${JSON.stringify(backup, null, 2)}\n`
}
