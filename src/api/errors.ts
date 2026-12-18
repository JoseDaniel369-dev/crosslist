/**
 * Las escrituras se lanzan sin `await` (offline-first): sin red no se resuelven
 * hasta volver la conexión, así que la interfaz no puede esperarlas. Si el
 * servidor acaba rechazando una (reglas, documento borrado por otro miembro),
 * el fallo llega aquí y la interfaz avisa con un mensaje.
 */
type WriteErrorHandler = (message: string) => void

let handler: WriteErrorHandler = (message) => console.error(message)

export function setWriteErrorHandler(next: WriteErrorHandler): void {
  handler = next
}

/**
 * Lanza una escritura sin esperarla y avisa si el servidor la rechaza.
 * `ignore` son códigos de error que no merecen aviso (p. ej. `not-found`: otro miembro borró el producto).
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
