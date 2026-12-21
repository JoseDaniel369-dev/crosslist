import { AlertTriangle, Ban } from 'lucide-react'
import { budgetStatus } from '../domain/budget'
import { formatPrice } from '../domain/pricing'

interface BudgetBarProps {
  spentCents: number
  budgetCents: number
}

/**
 * Barra del presupuesto: se llena con lo gastado. El estado se dice con palabras e icono además de
 * con el color del relleno: queda poco (≥ 80 %) y te has pasado (≥ 100 %).
 */
export function BudgetBar({ spentCents, budgetCents }: BudgetBarProps) {
  const status = budgetStatus(spentCents, budgetCents)
  const percent = Math.min(Math.round(status.ratio * 100), 100)
  const text =
    status.level === 'full'
      ? status.overCents > 0
        ? `Te has pasado ${formatPrice(status.overCents)}`
        : 'Has llegado al presupuesto'
      : status.level === 'warn'
        ? `Queda poco: ${formatPrice(status.remainingCents)}`
        : `Quedan ${formatPrice(status.remainingCents)}`
  return (
    <div className="flex items-center gap-2.5">
      <div
        role="meter"
        aria-label="Presupuesto gastado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent} % de ${formatPrice(budgetCents)}. ${text}`}
        className="h-3 min-w-0 flex-1 overflow-hidden rounded-[4px] border-[1.5px] border-outline"
      >
        <div
          className={`h-full origin-left transition-transform duration-200 ease-out motion-reduce:transition-none ${status.level === 'full' ? 'bg-missing-ink' : 'bg-ink'}`}
          style={{ transform: `scaleX(${percent / 100})` }}
        />
      </div>
      <p
        className={`flex shrink-0 items-center gap-1 text-[13px] font-extrabold tabular-nums ${status.level === 'full' ? 'text-missing-ink' : 'text-ink-2'}`}
      >
        {status.level === 'warn' && (
          <AlertTriangle aria-hidden className="size-3.5" strokeWidth={3} />
        )}
        {status.level === 'full' && <Ban aria-hidden className="size-3.5" strokeWidth={3} />}
        {text}
      </p>
    </div>
  )
}
