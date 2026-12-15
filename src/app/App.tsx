import { useMemo, useState } from 'react'
import { createStore } from '../storage/store'
import { todayISO } from '../lib/date'
import { DEFAULT_SCREEN, SCREENS, type Screen } from './navigation'
import { MonthScreen } from '../screens/MonthScreen'
import { TodayScreen } from '../screens/TodayScreen'

/** Каркас приложения: данные, экраны и нижние вкладки. */
export function App() {
  const [screen, setScreen] = useState<Screen>(DEFAULT_SCREEN)
  const store = useMemo(() => createStore(window.localStorage), [])
  const [state] = useState(() => store.load().state)
  const today = todayISO()

  return (
    <div className="app">
      <main className="app-main">
        {screen === 'today' ? (
          <TodayScreen date={today} entries={state.entries} />
        ) : (
          <MonthScreen />
        )}
      </main>

      <nav className="tabbar" aria-label="Экраны">
        {SCREENS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="tab"
            aria-current={screen === item.id ? 'page' : undefined}
            onClick={() => setScreen(item.id)}
          >
            <span className="tab-icon" aria-hidden="true">
              {item.id === 'today' ? '🌸' : '🗓️'}
            </span>
            <span className="tab-label">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
