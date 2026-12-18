import { describe, expect, it, vi } from 'vitest'
import {
  precacheUrls,
  serviceWorkerCacheName,
  serviceWorkerSource,
} from './serviceWorker'

const ORIGIN = 'https://beauty.test'
const BASE = '/beauty-calendar/'
const FILES = [
  'index.html',
  'assets/index-abc.js',
  'assets/index-def.css',
  'manifest.webmanifest',
  'icons/icon-192.png',
]

interface FakeResponse {
  ok: boolean
  body?: string
  /** Как в ответах с `Vary: Origin`: без ignoreVary такой ответ не находится. */
  vary?: string
}

interface FakeRequest {
  method: string
  url: string
  mode?: string
}

interface SwEvent {
  request?: FakeRequest
  waitUntil?: (promise: Promise<unknown>) => void
  respondWith?: (promise: Promise<unknown>) => void
}

type Listener = (event: SwEvent) => void

class TestResponse implements FakeResponse {
  ok: boolean
  body?: string
  vary?: string

  constructor(ok: boolean, body?: string, vary?: string) {
    this.ok = ok
    this.body = body
    this.vary = vary
  }

  static error(): TestResponse {
    return new TestResponse(false, 'error')
  }
}

function normalizeKey(
  input: string | { url: string },
  ignoreSearch: boolean,
): string {
  const raw = typeof input === 'string' ? input : input.url
  const url = new URL(raw, ORIGIN)
  if (ignoreSearch) url.search = ''
  return url.href
}

interface HarnessOptions {
  fetchImpl?: (url: string) => Promise<FakeResponse>
  initialCaches?: Record<string, Record<string, FakeResponse>>
}

function createHarness(options: HarnessOptions = {}) {
  const fetchCalls: string[] = []
  const fetchImpl =
    options.fetchImpl ??
    (async (url: string) => new TestResponse(true, `network:${url}`))
  const fetch = (input: string | { url: string }) => {
    const url = typeof input === 'string' ? input : input.url
    fetchCalls.push(url)
    return fetchImpl(url)
  }

  const store = new Map<string, Map<string, FakeResponse>>()
  for (const [name, entries] of Object.entries(options.initialCaches ?? {})) {
    const cache = new Map<string, FakeResponse>()
    for (const [url, response] of Object.entries(entries)) {
      cache.set(normalizeKey(url, false), response)
    }
    store.set(name, cache)
  }

  const caches = {
    async open(name: string) {
      let cache = store.get(name)
      if (!cache) {
        cache = new Map<string, FakeResponse>()
        store.set(name, cache)
      }
      const current = cache
      return {
        async addAll(urls: string[]) {
          for (const url of urls) {
            const response = await fetchImpl(url)
            if (!response.ok) throw new Error(`Не удалось загрузить ${url}`)
            current.set(normalizeKey(url, false), response)
          }
        },
        async match(request: string | { url: string }) {
          return current.get(normalizeKey(request, false))
        },
      }
    },
    async keys() {
      return [...store.keys()]
    },
    async delete(name: string) {
      return store.delete(name)
    },
    async match(
      request: string | { url: string },
      matchOptions?: { ignoreSearch?: boolean; ignoreVary?: boolean },
    ) {
      const key = normalizeKey(request, matchOptions?.ignoreSearch ?? false)
      for (const cache of store.values()) {
        const response = cache.get(key)
        if (!response) continue
        if (response.vary && !matchOptions?.ignoreVary) continue
        return response
      }
      return undefined
    },
  }

  const listeners = new Map<string, Listener[]>()
  const self = {
    location: new URL(`${ORIGIN}${BASE}sw.js`),
    addEventListener(type: string, listener: Listener) {
      const list = listeners.get(type) ?? []
      list.push(listener)
      listeners.set(type, list)
    },
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) },
  }

  const source = serviceWorkerSource({ version: 'v1', base: BASE, files: FILES })
  const run = new Function(
    'self',
    'caches',
    'fetch',
    'URL',
    'Response',
    source,
  ) as (...args: unknown[]) => void
  run(self, caches, fetch, URL, TestResponse)

  function dispatch(type: string, event: SwEvent) {
    const list = listeners.get(type) ?? []
    for (const listener of list) listener(event)
  }

  async function install() {
    const waits: Promise<unknown>[] = []
    dispatch('install', {
      waitUntil: (promise) => {
        waits.push(promise)
      },
    })
    await Promise.all(waits)
  }

  async function activate() {
    const waits: Promise<unknown>[] = []
    dispatch('activate', {
      waitUntil: (promise) => {
        waits.push(promise)
      },
    })
    await Promise.all(waits)
  }

  function requestFetch(request: FakeRequest): Promise<unknown> | undefined {
    let responded: Promise<unknown> | undefined
    dispatch('fetch', {
      request,
      respondWith: (promise) => {
        responded = promise
      },
    })
    return responded
  }

  return {
    self,
    caches,
    store,
    fetchCalls,
    install,
    activate,
    requestFetch,
    source,
  }
}

describe('precacheUrls', () => {
  it('собирает адреса с базой приложения, по порядку и без дублей', () => {
    expect(precacheUrls(BASE, ['icons/icon-192.png', 'index.html', 'index.html'])).toEqual([
      '/beauty-calendar/icons/icon-192.png',
      '/beauty-calendar/index.html',
    ])
  })

  it('сам service worker в кеш не попадает', () => {
    expect(precacheUrls(BASE, ['index.html', 'sw.js'])).toEqual([
      '/beauty-calendar/index.html',
    ])
  })

  it('нормализует базу и пути', () => {
    expect(precacheUrls('beauty-calendar', ['/index.html', './assets/a.js'])).toEqual([
      '/beauty-calendar/assets/a.js',
      '/beauty-calendar/index.html',
    ])
    expect(precacheUrls('/', ['index.html'])).toEqual(['/index.html'])
  })
})

describe('serviceWorkerCacheName', () => {
  it('содержит версию сборки', () => {
    expect(serviceWorkerCacheName('abc123')).toBe('beauty-calendar-cache-abc123')
  })
})

describe('service worker: установка и обновление', () => {
  it('кэширует всю сборку и сразу активируется', async () => {
    const harness = createHarness()
    await harness.install()

    const cache = harness.store.get(serviceWorkerCacheName('v1'))
    expect(cache).toBeTruthy()
    const cachedUrls = [...cache!.keys()].map(
      (url) => new URL(url).pathname,
    )
    expect(cachedUrls).toEqual([
      '/beauty-calendar/assets/index-abc.js',
      '/beauty-calendar/assets/index-def.css',
      '/beauty-calendar/icons/icon-192.png',
      '/beauty-calendar/index.html',
      '/beauty-calendar/manifest.webmanifest',
    ])
    expect(harness.self.skipWaiting).toHaveBeenCalledTimes(1)
  })

  it('не активируется, если не удалось скачать файл сборки', async () => {
    const harness = createHarness({
      fetchImpl: async () => new TestResponse(false),
    })
    await expect(harness.install()).rejects.toThrow()
    expect(harness.self.skipWaiting).not.toHaveBeenCalled()
  })

  it('при активации удаляет старые кеши приложения, но не чужие', async () => {
    const harness = createHarness({
      initialCaches: {
        [serviceWorkerCacheName('v1')]: {},
        [serviceWorkerCacheName('old')]: {},
        'other-app-cache': {},
      },
    })
    await harness.activate()

    expect([...harness.store.keys()].sort()).toEqual([
      'beauty-calendar-cache-v1',
      'other-app-cache',
    ])
    expect(harness.self.clients.claim).toHaveBeenCalledTimes(1)
  })
})

describe('service worker: работа офлайн', () => {
  it('открытие приложения онлайн отдаёт свежую страницу из сети', async () => {
    const harness = createHarness({
      initialCaches: {
        [serviceWorkerCacheName('v1')]: {
          '/beauty-calendar/index.html': new TestResponse(true, 'cached-index'),
        },
      },
      fetchImpl: async () => new TestResponse(true, 'network-index'),
    })
    const response = await harness.requestFetch({
      method: 'GET',
      url: `${ORIGIN}/beauty-calendar/`,
      mode: 'navigate',
    })

    expect(response).toEqual({ ok: true, body: 'network-index' })
    expect(harness.fetchCalls).toEqual([`${ORIGIN}/beauty-calendar/`])
  })

  it('открытие приложения без сети отдаёт сохранённую страницу', async () => {
    const harness = createHarness({
      initialCaches: {
        [serviceWorkerCacheName('v1')]: {
          '/beauty-calendar/index.html': new TestResponse(true, 'cached-index'),
        },
      },
      fetchImpl: async () => {
        throw new Error('offline')
      },
    })
    const response = await harness.requestFetch({
      method: 'GET',
      url: `${ORIGIN}/beauty-calendar/`,
      mode: 'navigate',
    })

    expect(response).toEqual({ ok: true, body: 'cached-index' })
  })

  it('если сеть вернула ошибку, открытие берёт сохранённую страницу', async () => {
    const harness = createHarness({
      initialCaches: {
        [serviceWorkerCacheName('v1')]: {
          '/beauty-calendar/index.html': new TestResponse(true, 'cached-index'),
        },
      },
      fetchImpl: async () => new TestResponse(false, 'not found'),
    })
    const response = await harness.requestFetch({
      method: 'GET',
      url: `${ORIGIN}/beauty-calendar/`,
      mode: 'navigate',
    })

    expect(response).toEqual({ ok: true, body: 'cached-index' })
  })

  it('без сети и без кеша возвращает ошибку, а не падает', async () => {
    const harness = createHarness({
      fetchImpl: async () => {
        throw new Error('offline')
      },
    })
    const response = await harness.requestFetch({
      method: 'GET',
      url: `${ORIGIN}/beauty-calendar/`,
      mode: 'navigate',
    })

    expect(response).toEqual({ ok: false, body: 'error' })
  })

  it('файлы сборки берутся из кеша без обращения к сети', async () => {
    const harness = createHarness({
      initialCaches: {
        [serviceWorkerCacheName('v1')]: {
          '/beauty-calendar/assets/index-abc.js': new TestResponse(true, 'cached-js'),
        },
      },
      fetchImpl: async () => {
        throw new Error('offline')
      },
    })
    const response = await harness.requestFetch({
      method: 'GET',
      url: `${ORIGIN}/beauty-calendar/assets/index-abc.js`,
    })

    expect(response).toEqual({ ok: true, body: 'cached-js' })
    expect(harness.fetchCalls).toEqual([])
  })

  it('файл сборки с параметром в адресе тоже находится в кеше', async () => {
    const harness = createHarness({
      initialCaches: {
        [serviceWorkerCacheName('v1')]: {
          '/beauty-calendar/icons/icon-192.png': new TestResponse(true, 'cached-icon'),
        },
      },
    })
    const response = await harness.requestFetch({
      method: 'GET',
      url: `${ORIGIN}/beauty-calendar/icons/icon-192.png?v=2`,
    })

    expect(response).toEqual({ ok: true, body: 'cached-icon' })
  })

  it('отдаёт файлы из кеша даже с заголовком Vary: Origin', async () => {
    const harness = createHarness({
      initialCaches: {
        [serviceWorkerCacheName('v1')]: {
          '/beauty-calendar/assets/index-abc.js': new TestResponse(
            true,
            'cached-js',
            'Origin',
          ),
          '/beauty-calendar/index.html': new TestResponse(
            true,
            'cached-index',
            'Origin',
          ),
        },
      },
      fetchImpl: async () => {
        throw new Error('offline')
      },
    })

    const asset = await harness.requestFetch({
      method: 'GET',
      url: `${ORIGIN}/beauty-calendar/assets/index-abc.js`,
    })
    const page = await harness.requestFetch({
      method: 'GET',
      url: `${ORIGIN}/beauty-calendar/`,
      mode: 'navigate',
    })

    expect(asset).toMatchObject({ ok: true, body: 'cached-js' })
    expect(page).toMatchObject({ ok: true, body: 'cached-index' })
  })

  it('файл вне кеша запрашивается из сети', async () => {
    const harness = createHarness({
      fetchImpl: async () => new TestResponse(true, 'from-network'),
    })
    const response = await harness.requestFetch({
      method: 'GET',
      url: `${ORIGIN}/beauty-calendar/assets/late.js`,
    })

    expect(response).toEqual({ ok: true, body: 'from-network' })
    expect(harness.fetchCalls).toEqual([`${ORIGIN}/beauty-calendar/assets/late.js`])
  })

  it('не вмешивается в POST и запросы на чужие сайты', () => {
    const harness = createHarness()

    expect(
      harness.requestFetch({
        method: 'POST',
        url: `${ORIGIN}/beauty-calendar/api`,
      }),
    ).toBeUndefined()
    expect(
      harness.requestFetch({
        method: 'GET',
        url: 'https://other.test/analytics.js',
      }),
    ).toBeUndefined()
    expect(harness.fetchCalls).toEqual([])
  })
})

describe('service worker: исходник', () => {
  it('не содержит ссылок на данные пользователя и сетевые сервисы', () => {
    const harness = createHarness()
    expect(harness.source).not.toContain('localStorage')
    expect(harness.source).not.toContain('indexedDB')
  })

  it('содержит все адреса сборки с базой', () => {
    const source = serviceWorkerSource({ version: 'v1', base: BASE, files: FILES })
    for (const url of precacheUrls(BASE, FILES)) {
      expect(source).toContain(JSON.stringify(url))
    }
  })
})
