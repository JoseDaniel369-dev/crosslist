import { useId, type InputHTMLAttributes, type Ref } from 'react'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string
  value: string
  onChange: (value: string) => void
  /** Ayuda bajo el campo. */
  hint?: string
  /** Error de validación: marca el campo como inválido y se lee junto a él. */
  error?: string | null
  inputRef?: Ref<HTMLInputElement>
}

/** Campo de texto del vestíbulo: 56 px, borde de 1,5 px y 16 px como mínimo (iOS no hace zoom). */
export function TextField({
  label,
  value,
  onChange,
  hint,
  error,
  inputRef,
  className = '',
  ...rest
}: TextFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ')
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[15px] font-bold text-ink-2">
        {label}
      </label>
      <input
        autoComplete="off"
        {...rest}
        ref={inputRef}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`mt-1.5 h-14 w-full rounded-xl border-outline bg-concourse ${error ? 'border-[3px] border-missing-ink' : 'border-[1.5px]'} px-3.5 text-[18px] font-semibold text-ink placeholder:text-ink-2 focus-visible:outline-3 focus-visible:outline-offset-2`}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-[15px] font-extrabold text-missing-ink">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="mt-1.5 text-[14px] font-semibold text-ink-2">
          {hint}
        </p>
      )}
    </div>
  )
}
