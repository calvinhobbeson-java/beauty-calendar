import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages отдаёт приложение из подпапки /beauty-calendar/,
// поэтому базовый путь нужен только для production-сборки.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/beauty-calendar/' : '/',
  plugins: [react()],
}))
