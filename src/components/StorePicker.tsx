import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { sortStores } from '../domain/stores'
import type { Store } from '../domain/types'

interface StorePickerProps {
  stores: readonly Store[]
  activeId: string | null
  onChange: (storeId: string) => void
  label?: string
}

/**
 * Elegir la tienda de hoy. Es un `<select>` nativo: en el móvil abre la rueda del sistema, que se
 * maneja con una mano y la leen los lectores de pantalla sin trabajo extra.
 */
export function StorePicker({
  stores,
  activeId,
  onChange,
  label = 'Tienda de hoy',
}: StorePickerProps) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block text-[15px] font-bold text-ink-2">
        {label}
      </label>
      <div className="relative mt-1.5">
        <select
          id={id}
          value={activeId ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="h-14 w-full appearance-none rounded-xl border-[1.5px] border-outline bg-concourse pr-12 pl-3.5 text-[18px] font-bold text-ink focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          {sortStores(stores).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2"
          strokeWidth={2.75}
        />
      </div>
    </div>
  )
}
