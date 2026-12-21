import { Check } from 'lucide-react'
import { useId } from 'react'
import { MEMBER_COLORS } from '../data/memberColors'

interface ColorPickerProps {
  label: string
  value: string
  onChange: (color: string) => void
}

/** Eight member colors. The chosen one has a ✓: it does not depend on color alone. */
export function ColorPicker({ label, value, onChange }: ColorPickerProps) {
  const group = useId()
  return (
    <fieldset>
      <legend className="text-[15px] font-bold text-ink-2">{label}</legend>
      <div className="mt-1.5 grid grid-cols-4 gap-2.5">
        {MEMBER_COLORS.map((c) => {
          const selected = c.value === value
          return (
            <label key={c.value} className="relative block">
              <input
                type="radio"
                name={group}
                value={c.value}
                checked={selected}
                onChange={() => onChange(c.value)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                style={{ background: c.value }}
                className="grid h-14 place-items-center rounded-xl text-white transition-transform duration-160 ease-out peer-checked:scale-[1.05] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--c-focus) active:scale-97 motion-reduce:transition-none"
              >
                {selected && <Check className="size-7" strokeWidth={3.5} />}
              </span>
              <span className="sr-only">{c.name}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
