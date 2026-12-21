import { useId } from 'react'

interface SwitchRowProps {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}

/** Settings switch: the state is written («Sí»/«No») as well as shown by the position. */
export function SwitchRow({ label, description, checked, onChange }: SwitchRowProps) {
  const id = useId()
  return (
    <div className="flex min-h-14 items-center gap-4 border-t-[1.5px] border-rule py-2 first:border-t-0">
      <div className="min-w-0 flex-1">
        <p id={id} className="text-[18px] leading-snug font-bold">
          {label}
        </p>
        <p className="text-[15px] leading-snug font-semibold text-ink-2">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        onClick={() => onChange(!checked)}
        className="flex h-14 min-w-[88px] shrink-0 items-center justify-end gap-2.5 rounded-xl pr-1 pl-2 text-[16px] font-extrabold"
      >
        {checked ? 'Sí' : 'No'}
        <span
          aria-hidden
          className={`relative h-8 w-14 rounded-full border-[1.5px] transition-colors duration-150 ease-out ${checked ? 'border-ink bg-signal' : 'border-outline bg-concourse-2'}`}
        >
          <span
            className={`absolute top-[3px] left-[3px] size-6 rounded-full bg-ink transition-transform duration-200 ease-in-out motion-reduce:transition-none ${checked ? 'translate-x-6' : 'translate-x-0'}`}
          />
        </span>
      </button>
    </div>
  )
}
