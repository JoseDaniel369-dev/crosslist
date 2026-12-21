import type { ReactNode } from 'react'

/**
 * Row of a data panel: the label on the left and the tabular figure on the right, 56 px.
 * The label starts at width 0 and grows into the gap, so it is never squashed: if the value is long
 * (a store name), the value is what wraps, up to 65 % of the width at most.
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
