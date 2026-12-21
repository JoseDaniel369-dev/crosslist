import { ChevronDown, Store as StoreIcon, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Link } from 'react-router'
import { estimatePending, formatEstimate } from '../domain/estimate'
import { formatPriceInput, parsePrice } from '../domain/pricing'
import type { Item, Store } from '../domain/types'
import { useTripPlan } from '../state/tripPlan'
import { MINOR } from './buttons'
import { StorePicker } from './StorePicker'
import { TextField } from './TextField'

interface TripPlanPanelProps {
  items: readonly Item[]
  prices: Readonly<Record<string, number>>
  stores: readonly Store[]
  activeStoreId: string | null
  storeName: string
  onChooseStore: (id: string) => void
}

/**
 * «Antes de ir»: la tienda de hoy, lo que costará la lista según los últimos precios y, si quieres,
 * un presupuesto. Cerrado ocupa una sola fila de 56 px que no cambia de altura al llegar los datos.
 */
export function TripPlanPanel({
  items,
  prices,
  stores,
  activeStoreId,
  storeName,
  onChooseStore,
}: TripPlanPanelProps) {
  const panelId = useId()
  const budgetCents = useTripPlan((p) => p.budgetCents)
  const setBudget = useTripPlan((p) => p.setBudget)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const estimate = estimatePending(items, prices)
  const summary =
    estimate.priced > 0
      ? `${formatEstimate(estimate.cents)} estimados`
      : items.length > 0
        ? 'Sin precios aún'
        : ''

  function commitBudget() {
    const text = (draft ?? '').trim()
    setDraft(null)
    if (!text) {
      setBudget(null)
      setError(null)
      return
    }
    const cents = parsePrice(text)
    if (cents == null || cents === 0) {
      setError('Escríbelo así: 60 o 60,50')
      return
    }
    setBudget(cents)
    setError(null)
  }

  return (
    <section aria-label="Tu compra de hoy" className="mt-3 border-y-[1.5px] border-rule">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex h-14 w-full items-center gap-3 text-left transition-colors duration-120 ease-out active:bg-concourse-2"
      >
        <StoreIcon aria-hidden className="size-5 shrink-0" strokeWidth={2.5} />
        <span className="min-w-0 flex-1 truncate text-[17px] font-extrabold">{storeName}</span>
        <span className="shrink-0 text-[15px] font-bold text-ink-2 tabular-nums">{summary}</span>
        <ChevronDown
          aria-hidden
          className={`size-5 shrink-0 transition-transform duration-150 ease-out motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          strokeWidth={2.75}
        />
      </button>

      {open && (
        <div id={panelId} className="rise space-y-5 pt-2 pb-5">
          <div>
            <StorePicker stores={stores} activeId={activeStoreId} onChange={onChooseStore} />
            <Link
              to="/tiendas"
              className="mt-2 inline-flex min-h-14 items-center text-[16px] font-extrabold underline underline-offset-4"
            >
              Orden del recorrido y tiendas
            </Link>
          </div>

          {estimate.unpriced > 0 && estimate.priced > 0 && (
            <p className="text-[15px] font-semibold text-ink-2">
              La estimación no cuenta {estimate.unpriced}{' '}
              {estimate.unpriced === 1 ? 'producto' : 'productos'} de los que aún no sabemos el
              precio en esta tienda.
            </p>
          )}

          <div className="flex items-end gap-3">
            <TextField
              label="Presupuesto de esta compra"
              value={draft ?? (budgetCents != null ? formatPriceInput(budgetCents) : '')}
              onChange={(v) => {
                setDraft(v)
                setError(null)
              }}
              onBlur={commitBudget}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
              error={error}
              inputMode="decimal"
              enterKeyHint="done"
              placeholder="Opcional, en euros"
              hint="Te avisamos al llegar al 80 % y al 100 %."
              className="min-w-0 flex-1"
            />
            {budgetCents != null && (
              <button
                type="button"
                onClick={() => {
                  setBudget(null)
                  setDraft(null)
                  setError(null)
                }}
                aria-label="Quitar el presupuesto"
                className={`${MINOR} !min-w-14 shrink-0 !px-0`}
              >
                <X aria-hidden className="size-5" strokeWidth={2.75} />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
