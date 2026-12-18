/** Ключи встроенных картинок-шагов инструкции по установке. */
export const INSTALL_ART_KEYS = [
  'ios-browser',
  'ios-share',
  'ios-home-menu',
  'ios-home-screen',
  'android-browser',
  'android-menu',
  'android-install-menu',
  'android-confirm',
] as const

export type InstallArtKey = (typeof INSTALL_ART_KEYS)[number]

export interface InstallStep {
  title: string
  text: string
  art: InstallArtKey
}

export interface InstallGuideData {
  id: 'iphone' | 'android'
  title: string
  note: string
  steps: readonly InstallStep[]
}

/**
 * Короткая инструкция по установке на домашний экран (SPEC 3.15):
 * iPhone — через «Поделиться», Android — через меню браузера.
 */
export const INSTALL_GUIDES: readonly InstallGuideData[] = [
  {
    id: 'iphone',
    title: 'iPhone (Safari)',
    note: 'Нужна iOS 16.4 или новее.',
    steps: [
      {
        title: 'Откройте в Safari',
        text: 'Откройте ссылку на календарь в Safari на iPhone.',
        art: 'ios-browser',
      },
      {
        title: 'Нажмите «Поделиться»',
        text: 'Кнопка «Поделиться» — квадрат со стрелкой вверх внизу экрана.',
        art: 'ios-share',
      },
      {
        title: 'На экран «Домой»',
        text: 'Прокрутите меню вниз и нажмите этот пункт.',
        art: 'ios-home-menu',
      },
      {
        title: 'Нажмите «Добавить»',
        text: 'Иконка появится на домашнем экране — приложение откроется без адресной строки.',
        art: 'ios-home-screen',
      },
    ],
  },
  {
    id: 'android',
    title: 'Android (Chrome или Samsung Internet)',
    note: 'Если пункта установки нет, обновите браузер.',
    steps: [
      {
        title: 'Откройте в браузере',
        text: 'Откройте ссылку на календарь в Chrome или Samsung Internet.',
        art: 'android-browser',
      },
      {
        title: 'Нажмите ⋮',
        text: 'Меню браузера — три точки в правом верхнем углу.',
        art: 'android-menu',
      },
      {
        title: 'Выберите «Установить приложение»',
        text: 'В Samsung Internet пункт может называться «Добавить на главный экран».',
        art: 'android-install-menu',
      },
      {
        title: 'Подтвердите установку',
        text: 'Нажмите «Установить» — иконка появится на домашнем экране.',
        art: 'android-confirm',
      },
    ],
  },
]
