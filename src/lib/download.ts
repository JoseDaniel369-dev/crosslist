/** Descarga un texto como archivo, sin servidor. */
export function downloadText(fileName: string, text: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  // El navegador necesita un momento para empezar la descarga antes de soltar el objeto.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
