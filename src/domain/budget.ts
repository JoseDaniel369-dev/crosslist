/**
 * Presupuesto opcional de la compra: cuánto se lleva gastado respecto a lo que se quiere gastar,
 * con avisos al 80 % y al 100 %. Todo en céntimos enteros.
 */

/** A partir de esta fracción se avisa de que queda poco. */
export const WARN_RATIO = 0.8

export type BudgetLevel = 'none' | 'ok' | 'warn' | 'full'

export interface BudgetStatus {
  level: BudgetLevel
  budgetCents: number | null
  spentCents: number
  /** Fracción gastada, sin tope: 1,2 = te has pasado un 20 %. */
  ratio: number
  /** Lo que queda por gastar (0 si te has pasado). */
  remainingCents: number
  /** Lo que te has pasado (0 si no). */
  overCents: number
}

export function budgetStatus(spentCents: number, budgetCents: number | null): BudgetStatus {
  if (budgetCents == null || budgetCents <= 0) {
    return {
      level: 'none',
      budgetCents: null,
      spentCents,
      ratio: 0,
      remainingCents: 0,
      overCents: 0,
    }
  }
  const ratio = spentCents / budgetCents
  return {
    level: ratio >= 1 ? 'full' : ratio >= WARN_RATIO ? 'warn' : 'ok',
    budgetCents,
    spentCents,
    ratio,
    remainingCents: Math.max(budgetCents - spentCents, 0),
    overCents: Math.max(spentCents - budgetCents, 0),
  }
}

/**
 * Qué umbral se acaba de cruzar hacia arriba al pasar de `before` a `after` gastado, para avisar una
 * sola vez. Cruzar los dos de golpe avisa del más alto. Al bajar (deshacer) no se avisa de nada.
 */
export function crossedLevel(
  beforeCents: number,
  afterCents: number,
  budgetCents: number | null,
): 'warn' | 'full' | null {
  if (budgetCents == null || budgetCents <= 0 || afterCents <= beforeCents) return null
  const before = budgetStatus(beforeCents, budgetCents).level
  const after = budgetStatus(afterCents, budgetCents).level
  if (after === before) return null
  if (after === 'full') return 'full'
  if (after === 'warn' && before === 'ok') return 'warn'
  return null
}

/** ¿Se cumplió el presupuesto? Sin presupuesto no hay nada que cumplir. */
export function metBudget(totalCents: number, budgetCents: number | null): boolean | null {
  if (budgetCents == null || budgetCents <= 0) return null
  return totalCents <= budgetCents
}
