/**
 * Скачивание текста как файла на устройство (SPEC 3.13).
 * Работает без сети: Blob и временная ссылка внутри страницы.
 */
export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string = 'application/json',
): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Safari/iOS успевает начать загрузку, только пока ссылка ещё жива.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
