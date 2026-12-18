/**
 * Генерация service worker для офлайн-режима (SPEC 3.15).
 *
 * Чистые функции: их использует сборка (vite.config.ts) и тесты.
 * Готовый sw.js содержит список файлов сборки, кеширует их при установке
 * и отдаёт из кеша без сети. Старые версии кеша удаляются при активации,
 * данные календаря лежат отдельно и обновлением не затрагиваются.
 */

export const SERVICE_WORKER_CACHE_PREFIX = 'beauty-calendar-cache-'

export function serviceWorkerCacheName(version: string): string {
  return `${SERVICE_WORKER_CACHE_PREFIX}${version}`
}

function normalizeBase(base: string): string {
  let normalized = base.trim()
  if (!normalized.startsWith('/')) normalized = `/${normalized}`
  if (!normalized.endsWith('/')) normalized = `${normalized}/`
  return normalized
}

function cleanFilePath(file: string): string {
  let clean = file.trim()
  while (clean.startsWith('./') || clean.startsWith('/')) {
    clean = clean.startsWith('./') ? clean.slice(2) : clean.slice(1)
  }
  return clean
}

/** Абсолютные адреса файлов сборки с учётом базового пути приложения. */
export function precacheUrls(base: string, files: readonly string[]): string[] {
  const normalizedBase = normalizeBase(base)
  const urls = new Set<string>()

  for (const file of files) {
    const clean = cleanFilePath(file)
    if (!clean || clean === 'sw.js') continue
    urls.add(`${normalizedBase}${clean}`)
  }

  return [...urls].sort()
}

export interface ServiceWorkerSourceOptions {
  /** Версия сборки: попадает в имя кеша и меняется при обновлении файлов. */
  version: string
  /** Базовый путь приложения, например "/beauty-calendar/" или "/". */
  base: string
  /** Файлы сборки относительно базового пути. */
  files: readonly string[]
}

export function serviceWorkerSource({
  version,
  base,
  files,
}: ServiceWorkerSourceOptions): string {
  if (!version.trim()) {
    throw new Error('Версия service worker не может быть пустой')
  }

  const normalizedBase = normalizeBase(base)
  const cacheName = serviceWorkerCacheName(version)
  const indexUrl = `${normalizedBase}index.html`
  const urls = precacheUrls(normalizedBase, files)

  return `/* Сгенерировано сборкой Beauty Calendar. Не редактируйте вручную. */
const CACHE_PREFIX = ${JSON.stringify(SERVICE_WORKER_CACHE_PREFIX)}
const CACHE_NAME = ${JSON.stringify(cacheName)}
const INDEX_URL = ${JSON.stringify(indexUrl)}
const PRECACHE_URLS = ${JSON.stringify(urls, null, 2)}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) return response
          return caches
            .match(INDEX_URL, { ignoreVary: true })
            .then((cached) => (cached ? cached : response))
        })
        .catch(() =>
          caches
            .match(INDEX_URL, { ignoreVary: true })
            .then((cached) => (cached ? cached : Response.error())),
        ),
    )
    return
  }

  event.respondWith(
    caches
      .match(request, { ignoreSearch: true, ignoreVary: true })
      .then((cached) => (cached ? cached : fetch(request))),
  )
})
`
}
