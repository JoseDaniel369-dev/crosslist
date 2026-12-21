import { ArrowLeft, Ban, Check, RotateCcw } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { BACK_BUTTON, MINOR, PRIMARY } from '../components/buttons'
import { DateBlock } from '../components/DateBlock'
import { StatRow } from '../components/StatRow'
import { formatDuration } from '../domain/pace'
import { formatPrice } from '../domain/pricing'
import { storeNameOf } from '../domain/stores'
import { formatTripDay, formatTripHour, tripDateBlock, tripProducts } from '../domain/stats'
import { useApp } from '../state/app'
import { useShopSession } from '../state/shopSession'
import { useAddItems } from '../state/useAddItems'

/** A trip from the history: what was bought, what was not available, and repeating it in one tap. */
export function TripDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const trip = useApp((s) => s.trips.find((t) => t.id === id))
  const stores = useApp((s) => s.stores)
  const products = useApp((s) => s.products)
  const items = useShopSession((s) => s.items)
  const { add } = useAddItems(items)

  const bought = useMemo(() => (trip ? tripProducts(trip) : []), [trip])
  const nameOf = (normName: string) => products.get(normName)?.displayName ?? normName

  if (!trip || trip.endedAt === null) {
    return (
      <div className="pb-6">
        <Link to="/historial" aria-label="Volver al historial" className={BACK_BUTTON}>
          <ArrowLeft aria-hidden className="size-6" strokeWidth={2.75} />
        </Link>
        <p className="mt-4 text-[17px] font-semibold text-ink-2">No se encuentra esta compra.</p>
      </div>
    )
  }

  const duration = trip.endedAt - trip.startedAt
  const date = tripDateBlock(trip.endedAt)
  const repeatable = [...bought, ...trip.missing]

  function repeat() {
    const plan = add(repeatable.map((n) => ({ name: nameOf(n), qty: null, unit: null })))
    if (!plan) return
    const count = plan.creates.length + plan.merges.length
    toast(
      count === 1 ? 'Añadido 1 producto a la lista.' : `Añadidos ${count} productos a la lista.`,
    )
    navigate('/')
  }

  return (
    <div className="pb-6">
      <Link to="/historial" aria-label="Volver al historial" className={BACK_BUTTON}>
        <ArrowLeft aria-hidden className="size-6" strokeWidth={2.75} />
      </Link>
      <div className="mt-3 flex items-center gap-4">
        <DateBlock day={date.day} month={date.month} />
        <h1 className="min-w-0 text-[28px] leading-tight font-extrabold">
          {formatTripDay(trip.endedAt)}
          <span className="font-semibold text-ink-2"> · {formatTripHour(trip.endedAt)}</span>
        </h1>
      </div>

      <dl className="mt-3">
        <StatRow label="Total">{formatPrice(trip.totalCents)}</StatRow>
        <StatRow label="Tienda">
          <span className="text-[17px] font-bold">{storeNameOf(stores, trip.storeId)}</span>
        </StatRow>
        {duration > 0 && duration < 12 * 3_600_000 && (
          <StatRow label="Tiempo">{formatDuration(duration)}</StatRow>
        )}
        {trip.budgetCents !== null && (
          <StatRow label={`Presupuesto de ${formatPrice(trip.budgetCents)}`}>
            {trip.totalCents <= trip.budgetCents ? (
              <span className="inline-flex items-center gap-1.5 text-cart-ink">
                <Check aria-hidden className="size-5" strokeWidth={3.25} />
                Cumplido
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-missing-ink">
                <Ban aria-hidden className="size-5" strokeWidth={3} />
                Te pasaste
              </span>
            )}
          </StatRow>
        )}
        {trip.score !== null && <StatRow label="Nota">{trip.score} / 100</StatRow>}
      </dl>

      <section className="mt-7" aria-labelledby="comprado">
        <h2 id="comprado" className="text-[20px] leading-tight font-extrabold">
          Comprado · {bought.length}
        </h2>
        <ol className="mt-2">
          {bought.map((n, i) => (
            <li
              key={n}
              className={`${i < 6 ? 'rise' : ''} flex min-h-12 items-center gap-3 border-b-[1.5px] border-rule text-[17px] font-semibold [overflow-wrap:anywhere] first:border-t-[1.5px]`}
              style={{ '--i': i } as React.CSSProperties}
            >
              <span
                aria-hidden
                className="w-4 shrink-0 text-[15px] font-bold text-ink-2 tabular-nums"
              >
                {i + 1}
              </span>
              {nameOf(n)}
            </li>
          ))}
        </ol>
      </section>

      {trip.missing.length > 0 && (
        <section className="mt-7" aria-labelledby="no-habia">
          <h2 id="no-habia" className="text-[20px] leading-tight font-extrabold">
            No había · {trip.missing.length}
          </h2>
          <ul className="mt-2">
            {trip.missing.map((n, i) => (
              <li
                key={n}
                className={`${i < 6 ? 'rise' : ''} flex min-h-12 items-center gap-3 border-b-[1.5px] border-rule text-[17px] font-semibold [overflow-wrap:anywhere] first:border-t-[1.5px]`}
                style={{ '--i': i } as React.CSSProperties}
              >
                <Ban aria-hidden className="size-5 shrink-0 text-missing-ink" strokeWidth={2.75} />
                {nameOf(n)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-7 flex flex-col gap-3">
        <button
          type="button"
          onClick={repeat}
          disabled={repeatable.length === 0}
          className={PRIMARY}
        >
          <RotateCcw aria-hidden className="size-5" strokeWidth={3} />
          Repetir esta compra
        </button>
        <Link to="/historial" className={`${MINOR} w-full`}>
          Volver al historial
        </Link>
      </div>
    </div>
  )
}
