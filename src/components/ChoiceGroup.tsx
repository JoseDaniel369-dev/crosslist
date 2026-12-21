import { Check } from 'lucide-react'
import { useId } from 'react'

interface ChoiceGroupProps<T extends string> {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}

/** Pick one option among a few: the chosen one has a ✓ and a thick border, not just color. */
export function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: ChoiceGroupProps<T>) {
  const group = useId()
  return (
    <fieldset>
      <legend className="text-[15px] font-bold text-ink-2">{label}</legend>
      <div className="mt-1.5 grid auto-cols-fr grid-flow-col gap-2 min-[360px]:gap-2.5">
        {options.map((o) => (
          <label key={o.value} className="relative block">
            <input
              type="radio"
              name={group}
              value={o.value}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
            />
            <span className="flex h-14 items-center justify-center gap-1 rounded-xl border-[1.5px] border-outline px-1 text-[15px] font-bold transition-colors duration-150 ease-out peer-checked:border-[3px] peer-checked:font-extrabold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 min-[360px]:gap-1.5 min-[360px]:px-2 min-[360px]:text-[16px]">
              {o.value === value && <Check aria-hidden className="size-4" strokeWidth={3.5} />}
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
