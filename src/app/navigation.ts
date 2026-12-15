/** Экраны приложения. Порядок совпадает с порядком вкладок внизу. */
export type Screen = 'today' | 'month'

export interface ScreenMeta {
  readonly id: Screen
  /** Подпись на вкладке. */
  readonly label: string
  /** Расшифровка для экранных читалок. */
  readonly hint: string
}

export const SCREENS: readonly ScreenMeta[] = [
  { id: 'today', label: 'Сегодня', hint: 'Процедуры на сегодня' },
  { id: 'month', label: 'Месяц', hint: 'Календарь на месяц' },
]

/** При открытии показываем сегодняшний день. */
export const DEFAULT_SCREEN: Screen = 'today'

export function isScreen(value: string): value is Screen {
  return SCREENS.some((screen) => screen.id === value)
}
