/**
 * Регистрация service worker приложения (SPEC 3.15).
 *
 * Новый service worker сам забирает управление (skipWaiting + clients.claim),
 * поэтому свежая версия подхватывается при следующем открытии приложения.
 * Регистрация никогда не роняет приложение: при ошибке просто работаем без неё.
 */

export interface ServiceWorkerContainerLike {
  register(
    url: string,
    options?: { scope?: string; updateViaCache?: 'imports' | 'all' | 'none' },
  ): Promise<ServiceWorkerRegistration>
}

export interface NavigatorLike {
  serviceWorker?: ServiceWorkerContainerLike
}

export interface RegisterServiceWorkerOptions {
  navigator?: NavigatorLike
  baseUrl?: string
  onError?: (error: unknown) => void
}

export function registerServiceWorker(
  options: RegisterServiceWorkerOptions = {},
): Promise<ServiceWorkerRegistration | null> {
  const navigatorLike =
    options.navigator ??
    (typeof navigator !== 'undefined' ? (navigator as NavigatorLike) : undefined)
  const container = navigatorLike?.serviceWorker
  if (!container) return Promise.resolve(null)

  const rawBase = options.baseUrl ?? import.meta.env.BASE_URL ?? '/'
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`
  const url = `${base}sw.js`

  return Promise.resolve()
    .then(() => container.register(url, { scope: base, updateViaCache: 'none' }))
    .catch((error: unknown) => {
      options.onError?.(error)
      return null
    })
}
