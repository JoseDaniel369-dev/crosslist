/**
 * Cifra con su palabra en singular o plural: `countLabel(1, 'producto', 'productos')` → «1 producto».
 * En español solo el 1 va en singular (el 0 va en plural: «0 productos»).
 */
export function countLabel(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`
}
