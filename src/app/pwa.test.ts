import { describe, expect, it } from 'vitest'
import manifestRaw from '../../public/manifest.webmanifest?raw'
import indexHtml from '../../index.html?raw'

interface ManifestIcon {
  src: string
  sizes: string
  type: string
  purpose?: string
}

interface WebAppManifest {
  name?: string
  short_name?: string
  description?: string
  lang?: string
  dir?: string
  start_url?: string
  scope?: string
  display?: string
  background_color?: string
  theme_color?: string
  icons?: ManifestIcon[]
}

const manifest = JSON.parse(manifestRaw) as WebAppManifest

describe('PWA-манифест (SPEC 3.15)', () => {
  it('называется Beauty Calendar, по-русски', () => {
    expect(manifest.name).toBe('Beauty Calendar')
    expect(manifest.lang).toBe('ru')
    expect(manifest.dir).toBe('ltr')
  })

  it('имеет короткое имя не длиннее 12 символов', () => {
    expect(manifest.short_name).toBeTruthy()
    expect(manifest.short_name!.length).toBeLessThanOrEqual(12)
  })

  it('открывается как отдельное приложение, без адресной строки', () => {
    expect(manifest.display).toBe('standalone')
  })

  it('стартует относительно своего расположения — работает и локально, и на Pages', () => {
    expect(manifest.start_url).toBe('.')
    expect(manifest.scope).toBe('.')
  })

  it('использует пастельные цвета из оформления', () => {
    expect(manifest.background_color).toBe('#FDF6F9')
    expect(manifest.theme_color).toBe('#FDF6F9')
  })

  it('объявляет PNG-иконки 192 и 512', () => {
    const icons = manifest.icons ?? []
    const png = icons.filter((icon) => icon.type === 'image/png')
    expect(png.map((icon) => icon.sizes).sort()).toEqual(['192x192', '512x512'])
    for (const icon of png) {
      expect(icon.src).toMatch(/^icons\/icon-\d+\.png$/)
    }
  })

  it('помечает иконку 512 пригодной для маскируемых значков', () => {
    const maskable = (manifest.icons ?? []).filter((icon) =>
      (icon.purpose ?? '').split(' ').includes('maskable'),
    )
    expect(maskable).toHaveLength(1)
    expect(maskable[0].sizes).toBe('512x512')
  })
})

describe('index.html (SPEC 3.15)', () => {
  it('подключает манифест', () => {
    expect(indexHtml).toContain('rel="manifest"')
    expect(indexHtml).toContain('manifest.webmanifest')
  })

  it('подключает иконку для домашнего экрана iPhone', () => {
    expect(indexHtml).toContain('rel="apple-touch-icon"')
    expect(indexHtml).toContain('icons/apple-touch-icon.png')
  })

  it('задаёт theme-color для светлой и тёмной темы', () => {
    expect(indexHtml).toMatch(/name="theme-color"[^>]*content="#FDF6F9"/)
    expect(indexHtml).toMatch(/name="theme-color"[^>]*media="\(prefers-color-scheme: dark\)"/)
  })
})
