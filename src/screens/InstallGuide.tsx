import { useId, useState } from 'react'
import { INSTALL_GUIDES, type InstallArtKey } from '../lib/installGuide'

const ART_LABELS: Record<InstallArtKey, string> = {
  'ios-browser': 'Открыть календарь в Safari',
  'ios-share': 'Кнопка «Поделиться»',
  'ios-home-menu': 'Пункт меню на экран «Домой»',
  'ios-home-screen': 'Иконка календаря на домашнем экране',
  'android-browser': 'Открыть календарь в браузере',
  'android-menu': 'Кнопка меню браузера — три точки',
  'android-install-menu': 'Пункт «Установить приложение»',
  'android-confirm': 'Подтверждение установки',
}

/** Встроенная картинка шага: без файлов и сети, цвета берёт из темы. */
function StepArt({ art }: { art: InstallArtKey }) {
  return (
    <svg
      className="install-step-art"
      viewBox="0 0 72 72"
      role="img"
      aria-label={ART_LABELS[art]}
    >
      <rect
        className="install-art-phone"
        x="15"
        y="4"
        width="42"
        height="64"
        rx="8"
      />

      {art === 'ios-browser' ? (
        <>
          <rect
            className="install-art-line"
            x="21"
            y="11"
            width="30"
            height="8"
            rx="4"
          />
          <circle className="install-art-accent" cx="36" cy="38" r="12" />
          <path
            className="install-art-on-accent-fill"
            d="M36 29 L40 41 L36 38.5 L32 41 Z"
          />
          <line className="install-art-line" x1="27" y1="60" x2="45" y2="60" />
        </>
      ) : null}

      {art === 'ios-share' ? (
        <>
          <circle className="install-art-accent" cx="36" cy="38" r="16" />
          <path
            className="install-art-on-accent"
            d="M30 34 H25 V48 H47 V34 H42"
          />
          <path className="install-art-on-accent" d="M36 43 V25 M30 31 L36 25 L42 31" />
        </>
      ) : null}

      {art === 'ios-home-menu' ? (
        <>
          <rect
            className="install-art-line"
            x="20"
            y="15"
            width="32"
            height="46"
            rx="6"
          />
          <line className="install-art-line" x1="25" y1="23" x2="43" y2="23" />
          <line className="install-art-line" x1="25" y1="30" x2="39" y2="30" />
          <line className="install-art-line" x1="25" y1="37" x2="45" y2="37" />
          <rect
            className="install-art-accent"
            x="23"
            y="45"
            width="26"
            height="11"
            rx="4"
          />
          <rect
            className="install-art-on-accent"
            x="26"
            y="48.5"
            width="5"
            height="4"
          />
          <path className="install-art-on-accent" d="M28.5 47 V54 M26 50.5 H31" />
          <line className="install-art-on-accent" x1="34" y1="50.5" x2="45" y2="50.5" />
        </>
      ) : null}

      {art === 'ios-home-screen' ? (
        <>
          <rect className="install-art-tile" x="22" y="16" width="10" height="10" rx="3" />
          <rect className="install-art-tile" x="35" y="16" width="10" height="10" rx="3" />
          <rect className="install-art-tile" x="48" y="16" width="10" height="10" rx="3" />
          <rect className="install-art-tile" x="22" y="30" width="10" height="10" rx="3" />
          <rect className="install-art-tile" x="48" y="30" width="10" height="10" rx="3" />
          <rect className="install-art-accent" x="35" y="30" width="10" height="10" rx="3" />
          <path
            className="install-art-on-accent-fill"
            d="M40 32.5 A3.5 3.5 0 1 0 42 37.5 A2.8 2.8 0 0 1 40 32.5 Z"
          />
          <rect className="install-art-tile" x="22" y="52" width="10" height="10" rx="3" />
          <rect className="install-art-tile" x="35" y="52" width="10" height="10" rx="3" />
          <rect className="install-art-tile" x="48" y="52" width="10" height="10" rx="3" />
        </>
      ) : null}

      {art === 'android-browser' ? (
        <>
          <rect
            className="install-art-line"
            x="20"
            y="11"
            width="32"
            height="9"
            rx="2"
          />
          <line className="install-art-line" x1="24" y1="15.5" x2="40" y2="15.5" />
          <circle className="install-art-accent" cx="48" cy="15.5" r="4.5" />
          <circle className="install-art-on-accent-fill" cx="46" cy="15.5" r="0.8" />
          <circle className="install-art-on-accent-fill" cx="48" cy="15.5" r="0.8" />
          <circle className="install-art-on-accent-fill" cx="50" cy="15.5" r="0.8" />
          <line className="install-art-line" x1="24" y1="29" x2="48" y2="29" />
          <line className="install-art-line" x1="24" y1="37" x2="42" y2="37" />
          <line className="install-art-line" x1="24" y1="45" x2="46" y2="45" />
          <line className="install-art-line" x1="27" y1="60" x2="45" y2="60" />
        </>
      ) : null}

      {art === 'android-menu' ? (
        <>
          <circle className="install-art-accent" cx="48" cy="15.5" r="5" />
          <circle className="install-art-on-accent-fill" cx="46" cy="15.5" r="0.9" />
          <circle className="install-art-on-accent-fill" cx="48" cy="15.5" r="0.9" />
          <circle className="install-art-on-accent-fill" cx="50" cy="15.5" r="0.9" />
          <rect
            className="install-art-line"
            x="30"
            y="24"
            width="22"
            height="28"
            rx="4"
          />
          <line className="install-art-line" x1="34" y1="31" x2="47" y2="31" />
          <line className="install-art-line" x1="34" y1="38" x2="45" y2="38" />
          <line className="install-art-line" x1="34" y1="45" x2="48" y2="45" />
        </>
      ) : null}

      {art === 'android-install-menu' ? (
        <>
          <rect
            className="install-art-line"
            x="19"
            y="18"
            width="34"
            height="36"
            rx="5"
          />
          <line className="install-art-line" x1="24" y1="24" x2="43" y2="24" />
          <rect
            className="install-art-accent"
            x="22"
            y="29"
            width="28"
            height="14"
            rx="5"
          />
          <path
            className="install-art-on-accent"
            d="M27 34 V39 M24 36.5 L27 39.5 L30 36.5 M23.5 41.5 H30.5"
          />
          <line className="install-art-on-accent" x1="33" y1="36" x2="46" y2="36" />
          <line className="install-art-line" x1="24" y1="48" x2="41" y2="48" />
        </>
      ) : null}

      {art === 'android-confirm' ? (
        <>
          <rect
            className="install-art-dialog"
            x="18"
            y="19"
            width="36"
            height="34"
            rx="7"
          />
          <line className="install-art-line" x1="23" y1="27" x2="45" y2="27" />
          <line className="install-art-line" x1="23" y1="33" x2="39" y2="33" />
          <rect
            className="install-art-line"
            x="22"
            y="42"
            width="13"
            height="7"
            rx="3.5"
          />
          <rect
            className="install-art-accent"
            x="37"
            y="42"
            width="13"
            height="7"
            rx="3.5"
          />
          <path className="install-art-on-accent" d="M40 45.5 L42 47.5 L47 43.5" />
        </>
      ) : null}
    </svg>
  )
}

/** Карточка «Установка на телефон» с пошаговой инструкцией для iPhone и Android. */
export function InstallGuide() {
  const [open, setOpen] = useState(false)
  const headingId = useId()
  const sheetTitleId = useId()

  return (
    <>
      <section className="install-guide" aria-labelledby={headingId}>
        <h2 className="install-guide-title" id={headingId}>
          Установка на телефон
        </h2>
        <p className="install-guide-hint">
          Добавьте календарь на домашний экран iPhone или Android — он откроется
          как приложение.
        </p>
        <button
          type="button"
          className="button button--ghost button--wide"
          onClick={() => setOpen(true)}
        >
          Как установить
        </button>
      </section>

      {open ? (
        <div className="sheet-backdrop">
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby={sheetTitleId}
          >
            <div className="day-sheet">
              <header className="day-sheet-head">
                <div className="app-header">
                  <h2 className="sheet-title" id={sheetTitleId}>
                    Как установить на телефон
                  </h2>
                  <p className="app-subtitle">
                    Коротко: как добавить календарь на домашний экран.
                  </p>
                </div>
                <button
                  type="button"
                  className="button day-sheet-close"
                  onClick={() => setOpen(false)}
                >
                  Закрыть
                </button>
              </header>

              {INSTALL_GUIDES.map((guide) => {
                const platformTitleId = `${sheetTitleId}-${guide.id}`
                return (
                  <section
                    key={guide.id}
                    className="install-platform"
                    aria-labelledby={platformTitleId}
                  >
                    <h3 className="install-platform-title" id={platformTitleId}>
                      {guide.title}
                    </h3>
                    <p className="field-hint">{guide.note}</p>
                    <ol className="install-steps">
                      {guide.steps.map((step, index) => (
                        <li key={step.art} className="install-step">
                          <StepArt art={step.art} />
                          <div className="install-step-body">
                            <p className="install-step-title">
                              <span
                                className="install-step-number"
                                aria-hidden="true"
                              >
                                {index + 1}
                              </span>
                              {step.title}
                            </p>
                            <p className="install-step-text">{step.text}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                )
              })}

              <p className="install-footnote">
                После первого открытия приложение работает без интернета.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
