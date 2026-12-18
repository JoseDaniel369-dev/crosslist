import { Plus } from 'lucide-react'
import { useId, useRef } from 'react'
import { getSection } from '../data/sections'
import type { Suggestion } from '../domain/suggest'

interface AddItemFieldProps {
  value: string
  onChange: (value: string) => void
  /** Texto libre (Enter o la primera fila). */
  onSubmit: (text: string) => void
  suggestions: readonly Suggestion[]
  onPick: (suggestion: Suggestion) => void
  /** Se pegó texto con varias líneas: se pasa al panel de pegar. */
  onPasteLines: (text: string) => void
}

const ROW =
  'flex h-14 w-full items-center gap-3 border-t-[1.5px] border-rule px-1 text-left text-[18px] font-bold transition-colors duration-120 ease-out active:bg-concourse-2'

/**
 * Campo para añadir productos. Mientras se escribe, las sugerencias ocupan el
 * sitio de la lista (no la empujan): primero «Añadir lo escrito» y debajo el
 * historial del hogar y el diccionario. Tras añadir, el campo se queda
 * enfocado para seguir con el siguiente.
 */
export function AddItemField({
  value,
  onChange,
  onSubmit,
  suggestions,
  onPick,
  onPasteLines,
}: AddItemFieldProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const text = value.trim()

  function submit(action: () => void) {
    action()
    inputRef.current?.focus()
  }

  return (
    <div>
      <label htmlFor={id} className="sr-only">
        Añadir un producto
      </label>
      <input
        ref={inputRef}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && text) onSubmit(text)
        }}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData('text')
          if (/[\r\n]/.test(pasted.trim())) {
            e.preventDefault()
            onPasteLines(pasted)
          }
        }}
        enterKeyHint="done"
        autoComplete="off"
        autoCapitalize="sentences"
        maxLength={120}
        placeholder="Añadir producto…"
        className="h-14 w-full rounded-xl border-[1.5px] border-outline bg-concourse px-3.5 text-[18px] font-semibold text-ink placeholder:text-ink-2 focus-visible:outline-3 focus-visible:outline-offset-2"
      />

      <p role="status" className="sr-only">
        {text &&
          (suggestions.length === 0 ? 'Sin sugerencias' : `${suggestions.length} sugerencias`)}
      </p>
      {text && (
        <div className="mt-3">
          <button type="button" onClick={() => submit(() => onSubmit(text))} className={ROW}>
            <Plus aria-hidden className="size-6 shrink-0" strokeWidth={2.75} />
            <span className="min-w-0 flex-1 truncate">Añadir «{text}»</span>
          </button>
          <ul aria-label="Sugerencias">
            {suggestions.map((s) => (
              <li key={s.name}>
                <button type="button" onClick={() => submit(() => onPick(s))} className={ROW}>
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <span className="shrink-0 text-[14px] font-semibold text-ink-2">
                    {getSection(s.sectionId).short}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
