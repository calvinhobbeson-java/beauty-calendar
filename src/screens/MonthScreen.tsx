/** Заглушка экрана «Месяц». Сетка появится в T3.1. */
export function MonthScreen() {
  return (
    <section className="screen">
      <header className="app-header">
        <h1 className="app-title">Месяц</h1>
        <p className="app-subtitle">Календарь с подсветкой дней</p>
      </header>

      <article className="card">
        <p className="card-title">Сетка впереди</p>
        <p className="card-text">
          Здесь будет месяц: дни с записями, точки и выбранные цвета. Ближайший
          шаг — T3.1.
        </p>
      </article>
    </section>
  )
}
