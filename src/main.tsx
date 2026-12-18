import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { registerServiceWorker } from './app/registerServiceWorker'
import './app/globals.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Не найден корневой элемент #root')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// В разработке service worker не нужен (мешает горячей перезагрузке),
// в собранной версии он обеспечивает работу без интернета.
if (import.meta.env.PROD) {
  void registerServiceWorker()
}
