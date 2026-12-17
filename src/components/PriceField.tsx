import { useId } from 'react'

interface PriceFieldProps {
  value: string
  onChange: (value: string) => void
  /** Texto de ayuda a la derecha: "último precio", "opcional"… */
  hint: string
  invalid: boolean
  /** Total de la línea ya formateado ("2,30 €") si hay cantidad > 1. */
  lineTotal: string | null
}

/**
 * Precio unitario en la propia tarjeta, precargado con el último precio.
 * Al tocarlo se selecciona todo para escribir encima. Teclado decimal.
 */
export function PriceField({ value, onChange, hint, invalid, lineTotal }: PriceFieldProps) {
  const hintId = useId()
  return (
    <div className="flex h-14 items-center gap-3">
      <label className="flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-xl border-[1.5px] border-board-outline bg-flap px-3.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-board-signal">
        <span className="sr-only">Precio por unidad, en euros</span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          placeholder="0,00"
          aria-invalid={invalid || undefined}
          aria-describedby={hintId}
          className="w-full min-w-0 bg-transparent font-flap text-[32px] leading-none text-flap-ink tabular-nums caret-board-signal outline-none placeholder:text-board-ink-2 focus-visible:outline-none"
        />
        <span aria-hidden="true" className="font-flap text-[26px] leading-none text-flap-ink">
          €
        </span>
        <span
          id={hintId}
          className={`ml-1 shrink-0 text-xs font-bold ${invalid ? 'text-board-error' : 'text-board-ink-2'}`}
        >
          {invalid ? (
            <>
              <span className="sr-only">Precio no válido. </span>Escríbelo así: 1,15
            </>
          ) : (
            hint
          )}
        </span>
      </label>
      {lineTotal && (
        <span className="font-flap text-[30px] leading-none whitespace-nowrap text-board-signal tabular-nums">
          <span className="sr-only">Total de la línea: </span>= {lineTotal}
        </span>
      )}
    </div>
  )
}
