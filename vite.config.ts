import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { serviceWorkerSource } from './src/app/serviceWorker.ts'

function listBuildFiles(dir: string, prefix = ''): string[] {
  const files: string[] = []

  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const relativePath = prefix ? `${prefix}/${item.name}` : item.name
    if (item.isDirectory()) {
      files.push(...listBuildFiles(join(dir, item.name), relativePath))
    } else if (item.isFile() && relativePath !== 'sw.js') {
      files.push(relativePath)
    }
  }

  return files.sort()
}

/**
 * После сборки пишет dist/sw.js со списком всех файлов сборки.
 * Версия кеша — хеш содержимого файлов: новая сборка = новый кеш,
 * старый удаляется при активации, данные в localStorage остаются.
 */
function serviceWorkerPlugin(): Plugin {
  let outDir = ''
  let base = '/'

  return {
    name: 'beauty-calendar-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      base = config.base
    },
    closeBundle() {
      const files = listBuildFiles(outDir)
      const hash = createHash('sha256')
      for (const file of files) {
        hash.update(file)
        hash.update('\0')
        hash.update(readFileSync(join(outDir, file)))
        hash.update('\0')
      }

      const source = serviceWorkerSource({
        version: hash.digest('hex').slice(0, 12),
        base,
        files,
      })
      writeFileSync(join(outDir, 'sw.js'), source, 'utf8')
    },
  }
}

// GitHub Pages отдаёт приложение из подпапки /beauty-calendar/,
// поэтому базовый путь нужен только для production-сборки.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/beauty-calendar/' : '/',
  plugins: [react(), serviceWorkerPlugin()],
}))
