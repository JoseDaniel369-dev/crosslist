/**
 * Writes are fired without `await` (offline-first): with no network they do not resolve
 * until the connection is back, so the UI cannot wait for them. If the
 * server ends up rejecting one (rules, document deleted by another member),
 * the failure arrives here and the UI shows a message.
 */
type WriteErrorHandler = (message: string) => void

let handler: WriteErrorHandler = (message) => console.error(message)

export function setWriteErrorHandler(next: WriteErrorHandler): void {
  handler = next
}

/**
 * Fires a write without waiting for it and warns if the server rejects it.
 * `ignore` are error codes not worth a warning (e.g. `not-found`: another member deleted the product).
 */
export function fireAndForget(write: Promise<unknown>, what: string, ignore: string[] = []): void {
  write.catch((error: unknown) => {
    if (ignore.includes(errorCode(error))) return
    console.error(`${what}:`, error)
    handler(`No se pudo guardar: ${what}`)
  })
}

export function errorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : ''
}
