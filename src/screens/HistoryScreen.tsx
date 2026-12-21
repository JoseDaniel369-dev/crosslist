import { ChevronRight, Flame, Lock, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { BoardPlate } from '../components/BoardPlate'
import { DateBlock } from '../components/DateBlock'
import { StatRow } from '../components/StatRow'
import { ACHIEVEMENTS, activeStreak, EMPTY_GAMIFICATION } from '../domain/achievements'
import { formatDuration } from '../domain/pace'
import { formatPrice } from '../domain/pricing'
import {
  averageSpend,
  formatTripDay,
  formatTripHour,
  monthKey,
  monthLabel,
  recentTrips,
  spendByMonth,
  spendByStore,
  topProducts,
  tripDateBlock,
} from '../domain/stats'
import { useNow } from '../lib/useNow'
import { storeNameOf } from '../domain/stores'
import { useApp } from '../state/app'
import { usePrefs } from '../state/prefs'
import { countLabel } from '../domain/plural'

/** Cuántas compras se listan de golpe; el resto se ve en las estadísticas. */
const SHOWN = 30

function Heading({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="text-[20px] leading-tight font-extrabold">
      {children}
    </h2>
  )
}

/**
 * Historial: las compras terminadas, cuánto se gasta al mes y por tienda, lo que más se compra y
 * los logros. Todo se calcula aquí a partir de `trips`; no hay índices ni consultas nuevas.
 */
export function HistoryScreen() {
  const trips = useApp((s) => s.trips)
  const stores = useApp((s) => s.stores)
  const products = useApp((s) => s.products)
  const meta = useApp((s) => s.gamification) ?? EMPTY_GAMIFICATION
  const zen = usePrefs((p) => p.zen)

  const list = useMemo(() => recentTrips(trips), [trips])
  const now = useNow()
  const months = useMemo(() => spendByMonth(trips, now), [trips, now])
  const byStore = useMemo(() => spendByStore(trips), [trips])
  const top = useMemo(() => topProducts(trips), [trips])
  const maxMonth = Math.max(...months.map((m) => m.totalCents), 1)
  const streak = activeStreak(meta, now)
  const currentMonth = monthKey(now)

  if (list.length === 0) {
    return (
      <div className="pb-6">
        <BoardPlate asHeading title="Historial" />
        <p className="rise mt-4 text-[17px] leading-snug font-semibold text-ink-2">
          Aquí quedarán tus compras terminadas, con cuánto gastas al mes y qué compras más. Termina
          la primera para empezar.
        </p>
      </div>
    )
  }

  return (
    <div className="pb-6">
      <BoardPlate asHeading title="Historial" value={String(list.length)} />

      <dl className="mt-3">
        <StatRow label="Compras hechas">{list.length}</StatRow>
        <StatRow label="Gasto medio por compra">{formatPrice(averageSpend(trips) ?? 0)}</StatRow>
        {!zen && streak > 0 && (
          <StatRow label="Racha de compras perfectas">
            <span className="inline-flex items-center gap-1.5">
              <Flame aria-hidden className="size-5" strokeWidth={2.75} />
              {streak} {streak === 1 ? 'semana' : 'semanas'}
            </span>
          </StatRow>
        )}
      </dl>

      <section className="mt-7" aria-labelledby="por-mes">
        <Heading id="por-mes">Gasto por mes</Heading>
        <ul className="mt-2">
          {months.map((m, i) => (
            <li
              key={m.key}
              className="flex min-h-14 items-center gap-3 border-b-[1.5px] border-rule first:border-t-[1.5px]"
            >
              <span className="w-16 shrink-0">
                <span className="block text-[16px] leading-tight font-bold">
                  {monthLabel(m.key)}
                </span>
                {m.key === currentMonth && (
                  <span className="block text-[13px] leading-tight font-bold whitespace-nowrap text-ink-2">
                    este mes
                  </span>
                )}
              </span>
              <span aria-hidden className="h-3 min-w-0 flex-1 rounded-sm bg-concourse-2">
                <span
                  className="grow-x block h-full rounded-sm bg-ink"
                  style={
                    {
                      width: `${(m.totalCents / maxMonth) * 100}%`,
                      '--i': i,
                    } as React.CSSProperties
                  }
                />
              </span>
              <span className="min-w-[84px] shrink-0 text-right text-[16px] font-extrabold tabular-nums">
                {formatPrice(m.totalCents)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {byStore.length > 1 && (
        <section className="mt-7" aria-labelledby="por-tienda">
          <Heading id="por-tienda">Gasto por tienda</Heading>
          <dl className="mt-2">
            {byStore.map((s) => (
              <StatRow key={s.storeId} label={storeNameOf(stores, s.storeId)}>
                {formatPrice(s.totalCents)}
              </StatRow>
            ))}
          </dl>
        </section>
      )}

      {top.length > 0 && (
        <section className="mt-7" aria-labelledby="mas-comprado">
          <Heading id="mas-comprado">Lo que más compras</Heading>
          <dl className="mt-2">
            {top.map((p) => (
              <StatRow key={p.normName} label={products.get(p.normName)?.displayName ?? p.normName}>
                {p.count} {p.count === 1 ? 'compra' : 'compras'}
              </StatRow>
            ))}
          </dl>
        </section>
      )}

      {!zen && (
        <section className="mt-7" aria-labelledby="logros">
          <Heading id="logros">Logros</Heading>
          <dl className="mt-2">
            {meta.records.bestScore !== undefined && (
              <StatRow label="Mejor nota">{meta.records.bestScore} / 100</StatRow>
            )}
            {meta.records.fastestMs !== undefined && (
              <StatRow label="Compra más rápida">
                {formatDuration(meta.records.fastestMs)}
                {meta.records.fastestItems ? ` · ${meta.records.fastestItems} prod.` : ''}
              </StatRow>
            )}
            {meta.bestStreak > 0 && (
              <StatRow label="Mejor racha">
                {meta.bestStreak} {meta.bestStreak === 1 ? 'semana' : 'semanas'}
              </StatRow>
            )}
          </dl>
          <ul>
            {ACHIEVEMENTS.map((a) => {
              const at = meta.unlocked[a.id]
              return (
                <li
                  key={a.id}
                  className="flex min-h-14 items-center gap-3 border-b-[1.5px] border-rule py-2"
                >
                  {at !== undefined ? (
                    <Trophy aria-hidden className="size-5 shrink-0" strokeWidth={2.75} />
                  ) : (
                    <Lock aria-hidden className="size-5 shrink-0 text-ink-2" strokeWidth={2.5} />
                  )}
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-[17px] leading-snug font-extrabold ${at === undefined ? 'text-ink-2' : ''}`}
                    >
                      {a.name}
                      <span className="sr-only">
                        {at !== undefined ? ' (conseguido)' : ' (por conseguir)'}
                      </span>
                    </span>
                    <span className="block text-[15px] leading-snug font-semibold text-ink-2">
                      {a.description}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="mt-7" aria-labelledby="compras">
        <Heading id="compras">Compras</Heading>
        <ul className="mt-2">
          {list.slice(0, SHOWN).map((t, i) => {
            const date = tripDateBlock(t.endedAt)
            return (
              <li
                key={t.id}
                className={`${i < 6 ? 'rise' : ''} border-b-[1.5px] border-rule first:border-t-[1.5px]`}
                style={{ '--i': i } as React.CSSProperties}
              >
                <Link
                  to={`/historial/${t.id}`}
                  className="flex min-h-[72px] items-center gap-3 py-2 transition-colors duration-120 ease-out active:bg-concourse-2"
                >
                  <DateBlock day={date.day} month={date.month} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] leading-snug font-bold">
                      <span className="sr-only">{formatTripDay(t.endedAt)}, </span>
                      <span aria-hidden>{date.weekday}</span>
                      <span className="font-semibold text-ink-2">
                        {' '}
                        · {formatTripHour(t.endedAt)}
                      </span>
                    </span>
                    <span className="block truncate text-[15px] leading-snug font-semibold text-ink-2">
                      {storeNameOf(stores, t.storeId)} ·{' '}
                      {countLabel(
                        new Set(t.sequence.map((s) => s.normName)).size,
                        'producto',
                        'productos',
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 text-[18px] font-extrabold tabular-nums">
                    {formatPrice(t.totalCents)}
                  </span>
                  <ChevronRight
                    aria-hidden
                    className="size-5 shrink-0 text-ink-2"
                    strokeWidth={2.5}
                  />
                </Link>
              </li>
            )
          })}
        </ul>
        {list.length > SHOWN && (
          <p className="mt-2 text-[15px] font-semibold text-ink-2">
            Se muestran las {SHOWN} últimas; las estadísticas cuentan las {list.length}.
          </p>
        )}
      </section>
    </div>
  )
}
