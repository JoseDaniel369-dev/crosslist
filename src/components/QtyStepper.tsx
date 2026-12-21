import { Minus, Plus } from 'lucide-react'
import { RollingText } from './RollingText'

interface QtyStepperProps {
  value: number
  max: number
}

interface Props extends QtyStepperProps {
  onChange: (value: number) => void
}

/**
 * «Solo hay 4»: how many of the requested units go into the cart. Two 56 px buttons and the figure in
 * the middle, on the board. It starts at all of them; lowering it makes the purchase partial and what is missing goes back to
 * the list when finishing.
 */
export function QtyStepper({ value, max, onChange }: Props) {
  const button =
    'grid size-14 shrink-0 place-items-center rounded-xl press aria-disabled:opacity-40'
  return (
    <div
      role="group"
      aria-label="Unidades que metes al carro"
      className="flex h-14 items-center justify-between rounded-xl border-[1.5px] border-board-outline"
    >
      <button
        type="button"
        onClick={() => value > 1 && onChange(value - 1)}
        aria-disabled={value <= 1}
        aria-label="Una menos"
        className={button}
      >
        <Minus aria-hidden className="size-6" strokeWidth={3} />
      </button>
      <p className="text-[18px] font-extrabold tabular-nums" aria-live="polite">
        <RollingText value={String(value)} /> de {max}
        <span className="sr-only"> unidades en el carro</span>
        <span aria-hidden="true" className="font-semibold text-board-ink-2">
          {' '}
          en el carro
        </span>
      </p>
      <button
        type="button"
        onClick={() => value < max && onChange(value + 1)}
        aria-disabled={value >= max}
        aria-label="Una más"
        className={button}
      >
        <Plus aria-hidden className="size-6" strokeWidth={3} />
      </button>
    </div>
  )
}
