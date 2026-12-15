import { DAY_COLORS, DAY_TEXT_COLOR } from '../ui/tokens'

/**
 * Временная витрина токенов (T1.1): палитра, типографика, карточка.
 * Заменяется настоящими экранами на шаге T1.2.
 */
export function App() {
  return (
    <main className="screen">
      <header className="app-header">
        <h1 className="app-title">Beauty Calendar</h1>
        <p className="app-subtitle">Календарь ухода</p>
      </header>

      <section className="section">
        <h2 className="section-title">Палитра дней</h2>
        <ul className="palette">
          {DAY_COLORS.map((color) => (
            <li
              key={color.id}
              className="swatch"
              style={{ background: color.hex, color: DAY_TEXT_COLOR }}
            >
              <span className="swatch-name">{color.name}</span>
              <span className="swatch-hex">{color.hex}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section">
        <h2 className="section-title">Карточка записи</h2>
        <article className="card">
          <p className="card-title">Маникюр</p>
          <p className="card-text">14:30 · записана к Оле</p>
        </article>
      </section>

      <p className="note">
        Это временная витрина: цвета, скругления, тени и текст. Экраны «Сегодня»
        и «Месяц» появятся на следующем шаге.
      </p>
    </main>
  )
}
