import { describe, expect, it, vi } from 'vitest'
import {
  registerServiceWorker,
  type NavigatorLike,
  type ServiceWorkerContainerLike,
} from './registerServiceWorker'

function fakeRegistration() {
  return { scope: '/beauty-calendar/' } as unknown as ServiceWorkerRegistration
}

describe('регистрация service worker (SPEC 3.15)', () => {
  it('ничего не делает, если service worker недоступен', async () => {
    const navigator: NavigatorLike = {}
    await expect(registerServiceWorker({ navigator })).resolves.toBeNull()
  })

  it('регистрирует sw.js с базой приложения и проверкой обновлений мимо кеша', async () => {
    const registration = fakeRegistration()
    const register = vi.fn().mockResolvedValue(registration)
    const navigator: NavigatorLike = { serviceWorker: { register } }

    const result = await registerServiceWorker({
      navigator,
      baseUrl: '/beauty-calendar/',
    })

    expect(register).toHaveBeenCalledWith('/beauty-calendar/sw.js', {
      scope: '/beauty-calendar/',
      updateViaCache: 'none',
    })
    expect(result).toBe(registration)
  })

  it('добавляет завершающий слэш к базе', async () => {
    const register = vi.fn().mockResolvedValue(fakeRegistration())
    const navigator: NavigatorLike = { serviceWorker: { register } }

    await registerServiceWorker({ navigator, baseUrl: '/beauty-calendar' })

    expect(register).toHaveBeenCalledWith('/beauty-calendar/sw.js', {
      scope: '/beauty-calendar/',
      updateViaCache: 'none',
    })
  })

  it('на пустой базе регистрирует от корня', async () => {
    const register = vi.fn().mockResolvedValue(fakeRegistration())
    const navigator: NavigatorLike = { serviceWorker: { register } }

    await registerServiceWorker({ navigator, baseUrl: '' })

    expect(register).toHaveBeenCalledWith('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    })
  })

  it('ошибка регистрации не ломает приложение и передаётся в onError', async () => {
    const error = new Error('нет доступа')
    const register = vi.fn().mockRejectedValue(error)
    const onError = vi.fn()
    const navigator: NavigatorLike = { serviceWorker: { register } }

    await expect(
      registerServiceWorker({ navigator, baseUrl: '/', onError }),
    ).resolves.toBeNull()
    expect(onError).toHaveBeenCalledWith(error)
  })

  it('синхронная ошибка регистрации тоже перехватывается', async () => {
    const error = new Error('сломалось')
    const register = vi.fn(() => {
      throw error
    })
    const onError = vi.fn()
    const navigator: NavigatorLike = {
      serviceWorker: {
        register: register as unknown as ServiceWorkerContainerLike['register'],
      },
    }

    await expect(
      registerServiceWorker({ navigator, baseUrl: '/', onError }),
    ).resolves.toBeNull()
    expect(onError).toHaveBeenCalledWith(error)
  })
})
