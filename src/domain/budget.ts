/**
 * Optional trip budget: how much has been spent compared with what you want to spend,
 * with warnings at 80 % and 100 %. Everything in integer cents.
 */

/** From this fraction on, a warning says there is little left. */
export const WARN_RATIO = 0.8

export type BudgetLevel = 'none' | 'ok' | 'warn' | 'full'

export interface BudgetStatus {
  level: BudgetLevel
  budgetCents: number | null
  spentCents: number
  /** Fraction spent, uncapped: 1.2 = you went 20 % over. */
  ratio: number
  /** What is left to spend (0 if you went over). */
  remainingCents: number
  /** How much you went over (0 if not). */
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
 * Which threshold was just crossed upwards going from `before` to `after` spent, to warn only
 * once. Crossing both at once warns about the higher one. Going down (undo) warns about nothing.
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

/** Was the budget met? Without a budget there is nothing to meet. */
export function metBudget(totalCents: number, budgetCents: number | null): boolean | null {
  if (budgetCents == null || budgetCents <= 0) return null
  return totalCents <= budgetCents
}
