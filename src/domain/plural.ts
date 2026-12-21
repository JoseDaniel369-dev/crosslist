/**
 * A figure with its word in singular or plural: `countLabel(1, 'producto', 'productos')` → «1 producto».
 * In Spanish only 1 takes the singular (0 takes the plural: «0 productos»).
 */
export function countLabel(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`
}
