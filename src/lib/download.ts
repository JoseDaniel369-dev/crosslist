/** Downloads a text as a file, with no server. */
export function downloadText(fileName: string, text: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  // The browser needs a moment to start the download before releasing the object.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
