import type { ReactNode } from 'react'

/**
 * Fila de un panel de datos: la etiqueta a la izquierda y la cifra tabular a la derecha, 56 px.
 * La etiqueta parte de ancho 0 y crece en el hueco, así que nunca se aplasta: si el valor es largo
 * (el nombre de una tienda), es el valor el que se parte, hasta un 65 % del ancho como mucho.
 */
export function StatRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-4 border-b-[1.5px] border-rule py-2 first:border-t-[1.5px]">
      <dt className="min-w-0 flex-1 text-[17px] font-semibold [overflow-wrap:anywhere] text-ink-2">
        {label}
      </dt>
      <dd className="max-w-[65%] min-w-0 text-right text-[19px] font-extrabold [overflow-wrap:anywhere] tabular-nums">
        {children}
      </dd>
    </div>
  )
}
