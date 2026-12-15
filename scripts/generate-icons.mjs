/**
 * Генератор иконок приложения: пастельная луна на розовом фоне.
 * Без зависимостей — PNG собирается напрямую через zlib.
 *
 * Запуск: node scripts/generate-icons.mjs
 * Результат: public/icons/icon-192.png, icon-512.png, apple-touch-icon.png
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const iconsDir = resolve(here, '..', 'public', 'icons')

// Цвета: Пудровая роза (#F3C6CE) и тёплый крем для луны.
const BACKGROUND = [0xf3, 0xc6, 0xce]
const MOON = [0xff, 0xf7, 0xef]

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) {
    c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const typeBuffer = Buffer.from(type, 'latin1')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])))
  return Buffer.concat([length, typeBuffer, data, crc])
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // глубина цвета
  ihdr[9] = 6 // RGBA

  const rowLength = size * 4 + 1
  const raw = Buffer.alloc(rowLength * size)
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * rowLength
    raw[rowStart] = 0 // фильтр none
    rgba.copy(raw, rowStart + 1, y * size * 4, (y + 1) * size * 4)
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const insideCircle = (x, y, cx, cy, r) => {
  const dx = x - cx
  const dy = y - cy
  return dx * dx + dy * dy <= r * r
}

// Луна: большой круг минус смещённый вырез. Всё в пределах безопасной
// зоны maskable-иконки (внутренние 80%).
const MOON_SHAPE = { cx: 0.5, cy: 0.52, r: 0.3 }
const MOON_CUT = { cx: 0.655, cy: 0.4, r: 0.265 }
const SPARKS = [
  { x: 0.27, y: 0.29, r: 0.018 },
  { x: 0.75, y: 0.24, r: 0.013 },
  { x: 0.74, y: 0.74, r: 0.015 },
]

const SAMPLES = 4 // сглаживание краёв

function render(size) {
  const rgba = Buffer.alloc(size * size * 4)
  const total = SAMPLES * SAMPLES

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let moonHits = 0

      for (let sy = 0; sy < SAMPLES; sy += 1) {
        for (let sx = 0; sx < SAMPLES; sx += 1) {
          const x = (px + (sx + 0.5) / SAMPLES) / size
          const y = (py + (sy + 0.5) / SAMPLES) / size
          const inMoon =
            insideCircle(x, y, MOON_SHAPE.cx, MOON_SHAPE.cy, MOON_SHAPE.r) &&
            !insideCircle(x, y, MOON_CUT.cx, MOON_CUT.cy, MOON_CUT.r)
          const inSpark = SPARKS.some((s) => insideCircle(x, y, s.x, s.y, s.r))
          if (inMoon || inSpark) moonHits += 1
        }
      }

      const coverage = moonHits / total
      const index = (py * size + px) * 4
      for (let channel = 0; channel < 3; channel += 1) {
        rgba[index + channel] = Math.round(
          BACKGROUND[channel] + (MOON[channel] - BACKGROUND[channel]) * coverage,
        )
      }
      rgba[index + 3] = 255
    }
  }

  return rgba
}

mkdirSync(iconsDir, { recursive: true })

const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]

for (const [name, size] of targets) {
  const file = join(iconsDir, name)
  writeFileSync(file, encodePng(size, render(size)))
  console.log(`${name}: ${size}x${size}`)
}
