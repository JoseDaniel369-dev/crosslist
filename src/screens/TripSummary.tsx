import { ArrowDown, ArrowUp, Ban, Check, Flame, Trophy } from 'lucide-react'
import { Link, Navigate } from 'react-router'
import { PRIMARY, THUMB_ZONE } from '../components/buttons'
import { CountUp } from '../components/CountUp'
import { FlapBoard } from '../components/flap/FlapBoard'
import { SegmentBar } from '../components/SegmentBar'
import { StatRow } from '../components/StatRow'
import { Avatar } from '../components/Avatar'
import { getAchievement } from '../domain/achievements'
import { formatDuration } from '../domain/pace'
import { scoreSegments } from '../domain/scoring'
import { describePriceChange, formatPrice, formatPriceDiff } from '../domain/pricing'
import { useApp } from '../state/app'
import { useLastTrip } from '../state/lastTrip'
import { usePrefs } from '../state/prefs'

/**
 * Resumen al terminar la compra: tiempo, productos, total y lo que no había. Se enseña una vez, en
 * cuanto se cierra la compra; el historial conserva el resto.
 */
export function TripSummary() {
  const report = useLastTrip((s) => s.report)
  const members = useApp((s) => s.members)
  const showScoreboard = usePrefs((p) => p.scoreboard && !p.zen)
  if (!report) return <Navigate to="/" replace />
  const memberOf = (uid: string) => members.find((m) => m.uid === uid)

  const { budgetCents, budgetMet } = report
  const segments = report.score ? scoreSegments(report.score) : []
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pt-[max(12px,env(safe-area-inset-top))]">
      <h1 className="sr-only">Compra terminada</h1>

      <section className="rounded-[22px] bg-board px-4 pt-4 pb-[18px] text-flap-ink">
        <FlapBoard text="COMPRA HECHA" className="h-[124px]" />
      </section>

      <dl className="rise mt-5">
        <StatRow label="Total">
          <CountUp value={formatPrice(report.totalCents)} />
        </StatRow>
        <StatRow label="Productos en el carro">{report.purchasedCount}</StatRow>
        {report.durationMs !== null && (
          <StatRow label="Tiempo">{formatDuration(report.durationMs)}</StatRow>
        )}
        <StatRow label="Tienda">
          <span className="text-[17px] font-bold">{report.storeName}</span>
        </StatRow>
        {budgetCents != null && (
          <StatRow label={`Presupuesto de ${formatPrice(budgetCents)}`}>
            {budgetMet ? (
              <span className="inline-flex items-center gap-1.5 text-cart-ink">
                <Check aria-hidden className="size-5" strokeWidth={3.25} />
                Cumplido
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-missing-ink">
                <Ban aria-hidden className="size-5" strokeWidth={3} />
                Te pasaste {formatPrice(report.totalCents - budgetCents)}
              </span>
            )}
          </StatRow>
        )}
      </dl>

      {report.score && (
        <section
          className="rise mt-7"
          style={{ '--i': 1 } as React.CSSProperties}
          aria-labelledby="nota"
        >
          <h2
            id="nota"
            className="flex items-baseline justify-between text-[20px] leading-tight font-extrabold"
          >
            Tu nota
            <span className="text-[28px] tabular-nums">
              {report.score.score}
              <span className="text-[17px] font-bold text-ink-2"> / 100</span>
            </span>
          </h2>
          <div className="mt-3">
            <SegmentBar
              label="Reparto de la nota"
              segments={segments.map((x) => ({
                label: `${x.label}: ${x.points} de ${x.max} puntos`,
                fill: x.max > 0 ? x.points / x.max : 0,
              }))}
            />
          </div>
          <dl className="mt-2">
            {segments.map((x) => (
              <StatRow key={x.key} label={x.label}>
                {x.points} pts
              </StatRow>
            ))}
          </dl>
          {(report.forgotten.length > 0 || report.backtracks > 0) && (
            <p className="mt-2 text-[15px] leading-snug font-semibold text-ink-2">
              {report.forgotten.length > 0 &&
                `Se quedaron pendientes: ${report.forgotten.slice(0, 4).join(', ')}${report.forgotten.length > 4 ? '…' : ''}. `}
              {report.backtracks > 0 &&
                `Volviste ${report.backtracks === 1 ? 'una vez' : `${report.backtracks} veces`} a una sección que ya habías dejado.`}
            </p>
          )}
        </section>
      )}

      {(report.achievements.length > 0 || report.records.length > 0 || report.streak) && (
        <section
          className="rise mt-7"
          style={{ '--i': 2 } as React.CSSProperties}
          aria-labelledby="logros-nuevos"
        >
          <h2 id="logros-nuevos" className="text-[20px] leading-tight font-extrabold">
            Lo que has conseguido
          </h2>
          <ul className="mt-2">
            {report.records.includes('score') && (
              <li className="pop flex min-h-14 items-center gap-3 border-b-[1.5px] border-rule first:border-t-[1.5px]">
                <Trophy aria-hidden className="size-5 shrink-0" strokeWidth={2.75} />
                <span className="text-[17px] font-bold">Nueva mejor nota</span>
              </li>
            )}
            {report.records.includes('fastest') && (
              <li className="pop flex min-h-14 items-center gap-3 border-b-[1.5px] border-rule first:border-t-[1.5px]">
                <Trophy aria-hidden className="size-5 shrink-0" strokeWidth={2.75} />
                <span className="text-[17px] font-bold">Tu compra más rápida hasta ahora</span>
              </li>
            )}
            {report.streak && (
              <li className="pop flex min-h-14 items-center gap-3 border-b-[1.5px] border-rule first:border-t-[1.5px]">
                <Flame aria-hidden className="size-5 shrink-0" strokeWidth={2.75} />
                <span className="text-[17px] font-bold">
                  Racha: {report.streak} {report.streak === 1 ? 'semana' : 'semanas'} con compra
                  perfecta
                </span>
              </li>
            )}
            {report.achievements.map((id) => {
              const a = getAchievement(id)
              if (!a) return null
              return (
                <li
                  key={id}
                  className="pop flex min-h-14 items-center gap-3 border-b-[1.5px] border-rule py-2 first:border-t-[1.5px]"
                >
                  <Trophy aria-hidden className="size-5 shrink-0" strokeWidth={2.75} />
                  <span className="min-w-0">
                    <span className="block text-[17px] leading-snug font-extrabold">{a.name}</span>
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

      {showScoreboard && report.byPerson.length > 1 && (
        <section className="mt-7" aria-labelledby="marcador">
          <h2 id="marcador" className="text-[20px] leading-tight font-extrabold">
            Marcador del equipo
          </h2>
          <ol className="mt-2">
            {report.byPerson.map((p) => {
              const m = memberOf(p.uid)
              return (
                <li
                  key={p.uid}
                  className="flex min-h-14 items-center gap-3 border-b-[1.5px] border-rule first:border-t-[1.5px]"
                >
                  <Avatar name={m?.displayName ?? '?'} color={m?.color ?? '#475569'} size={32} />
                  <span className="min-w-0 flex-1 truncate text-[17px] font-bold">
                    {m?.displayName ?? 'Alguien'}
                  </span>
                  <span className="text-[17px] font-extrabold tabular-nums">
                    {p.count} {p.count === 1 ? 'producto' : 'productos'}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      {report.priceChanges.length > 0 && (
        <section className="mt-7" aria-labelledby="cambios-precio">
          <h2 id="cambios-precio" className="text-[20px] leading-tight font-extrabold">
            Precios que han cambiado
          </h2>
          <ul className="mt-2">
            {report.priceChanges.slice(0, 8).map((c) => (
              <li
                key={c.name}
                className="flex min-h-14 items-center justify-between gap-3 border-b-[1.5px] border-rule first:border-t-[1.5px]"
              >
                <span className="min-w-0 text-[17px] font-semibold [overflow-wrap:anywhere]">
                  {c.name}
                </span>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 text-[17px] font-extrabold tabular-nums ${c.direction === 'up' ? 'text-missing-ink' : 'text-cart-ink'}`}
                >
                  <span className="sr-only">{describePriceChange(c)}</span>
                  <span aria-hidden="true" className="inline-flex items-center gap-1">
                    {c.direction === 'up' ? (
                      <ArrowUp className="size-4" strokeWidth={3} />
                    ) : (
                      <ArrowDown className="size-4" strokeWidth={3} />
                    )}
                    {formatPriceDiff(c.diffCents)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {report.shortfalls.length > 0 && (
        <section className="mt-7" aria-labelledby="faltaron">
          <h2 id="faltaron" className="text-[20px] leading-tight font-extrabold">
            Faltaron unidades
          </h2>
          <p className="mt-1 text-[15px] font-semibold text-ink-2">
            Lo que no entró vuelve a la lista con la cantidad que queda.
          </p>
          <ul className="mt-2">
            {report.shortfalls.map((s) => (
              <li
                key={s.name}
                className="flex min-h-14 items-center justify-between gap-3 border-b-[1.5px] border-rule first:border-t-[1.5px]"
              >
                <span className="min-w-0 text-[17px] font-semibold [overflow-wrap:anywhere]">
                  {s.name}
                </span>
                <span className="shrink-0 text-[17px] font-extrabold tabular-nums">
                  {s.remaining === 1 ? 'falta 1' : `faltan ${s.remaining}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {report.missing.length > 0 && (
        <section className="mt-7" aria-labelledby="no-habia">
          <h2 id="no-habia" className="text-[20px] leading-tight font-extrabold">
            No había
          </h2>
          <p className="mt-1 text-[15px] font-semibold text-ink-2">
            Se quedan en la lista para la próxima compra.
          </p>
          <ul className="mt-2">
            {report.missing.map((name) => (
              <li
                key={name}
                className="flex min-h-14 items-center gap-3 border-b-[1.5px] border-rule first:border-t-[1.5px]"
              >
                <Ban aria-hidden className="size-5 shrink-0 text-missing-ink" strokeWidth={2.75} />
                <span className="min-w-0 text-[17px] font-semibold [overflow-wrap:anywhere]">
                  {name}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex-1" />
      <div className={`${THUMB_ZONE} mt-6`}>
        <Link to="/" className={PRIMARY}>
          Volver a la lista
        </Link>
      </div>
    </main>
  )
}
