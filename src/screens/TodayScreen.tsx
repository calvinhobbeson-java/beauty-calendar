/** Заглушка экрана «Сегодня». Список процедур появится в T2.2. */
export function TodayScreen() {
  return (
    <section className="screen">
      <header className="app-header">
        <h1 className="app-title">Сегодня</h1>
        <p className="app-subtitle">Процедуры на сегодняшний день</p>
      </header>

      <article className="card">
        <p className="card-title">Пока пусто</p>
        <p className="card-text">
          Здесь появится список процедур с временем, заметкой и галочкой
          «сделано». Ближайший шаг — T2.2.
        </p>
      </article>
    </section>
  )
}
