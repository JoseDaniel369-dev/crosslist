import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { deleteTemplate, saveTemplate } from '../api/templates'
import {
  cleanTemplateName,
  itemsToTemplate,
  MAX_TEMPLATES,
  MAX_TEMPLATE_NAME,
  templateToParsed,
  type Template,
} from '../domain/templates'
import type { ParsedItem } from '../domain/parseList'
import type { Item } from '../domain/types'
import { MINOR, PRIMARY, THUMB_ZONE_ABOVE_NAV } from './buttons'
import { showUndoToast } from './undoToast'
import { TextField } from './TextField'

interface TemplatesPanelProps {
  hid: string
  templates: readonly Template[]
  items: readonly Item[]
  onAdd: (items: ParsedItem[]) => void
  onClose: () => void
}

/**
 * Plantillas: conjuntos de productos que se añaden de golpe («Barbacoa», «Desayuno semanal»), y
 * guardar la lista de ahora como una nueva.
 */
export function TemplatesPanel({ hid, templates, items, onAdd, onClose }: TemplatesPanelProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [justAdded, setJustAdded] = useState<string | null>(null)
  const current = itemsToTemplate(items)

  function save() {
    const clean = cleanTemplateName(name)
    if (!clean) {
      setError('Pon un nombre a la plantilla.')
      return
    }
    if (current.length === 0) {
      setError('La lista no tiene productos pendientes que guardar.')
      return
    }
    saveTemplate(hid, clean, current)
    setName('')
    setError(null)
  }

  function remove(t: Template) {
    deleteTemplate(hid, t.id)
    showUndoToast({
      status: 'removed',
      name: `Plantilla ${t.name}`,
      onUndo: () => saveTemplate(hid, t.name, t.items),
    })
  }

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-extrabold">Plantillas</h1>
      <p className="mt-1 text-[16px] font-semibold text-ink-2">
        Listas que repites: se añaden de golpe, y lo que ya esté en la lista suma cantidad.
      </p>

      {templates.length === 0 ? (
        <p className="mt-6 text-[17px] font-semibold text-ink-2">
          Aún no tienes ninguna. Guarda la lista de ahora con un nombre y la tendrás a un toque.
        </p>
      ) : (
        <ul className="mt-4" aria-label="Tus plantillas">
          {templates.map((t) => (
            <li
              key={t.id}
              className="flex items-stretch border-t-[1.5px] border-rule last:border-b-[1.5px]"
            >
              <button
                type="button"
                onClick={() => {
                  onAdd(templateToParsed(t))
                  setJustAdded(t.id)
                }}
                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 text-left transition-colors duration-120 ease-out active:bg-concourse-2"
              >
                <Plus aria-hidden className="size-6 shrink-0" strokeWidth={3} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[18px] leading-snug font-bold break-words">
                    <span className="sr-only">Añadir la plantilla </span>
                    {t.name}
                  </span>
                  <span
                    aria-live="polite"
                    className="block text-[15px] leading-snug font-semibold text-ink-2"
                  >
                    {justAdded === t.id
                      ? 'Añadida a la lista'
                      : `${t.items.length} ${t.items.length === 1 ? 'producto' : 'productos'}`}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => remove(t)}
                aria-label={`Borrar la plantilla ${t.name}`}
                className="grid size-14 shrink-0 place-items-center rounded-xl transition-colors duration-120 ease-out active:bg-concourse-2"
              >
                <Trash2 aria-hidden className="size-5 text-ink-2" strokeWidth={2.5} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-8 border-t-[1.5px] border-rule pt-6">
        <h2 className="text-[20px] leading-tight font-extrabold">Guardar la lista de ahora</h2>
        {templates.length >= MAX_TEMPLATES ? (
          <p className="mt-2 text-[16px] font-semibold text-ink-2">
            Ya tienes el máximo de plantillas. Borra alguna para guardar otra.
          </p>
        ) : (
          <form
            className="mt-3"
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <TextField
              label="Nombre de la plantilla"
              value={name}
              onChange={(v) => {
                setName(v)
                setError(null)
              }}
              error={error}
              maxLength={MAX_TEMPLATE_NAME}
              enterKeyHint="done"
              placeholder="Barbacoa, Desayuno semanal…"
              hint={
                current.length > 0
                  ? current.length === 1
                    ? 'Se guarda el producto pendiente.'
                    : `Se guardan los ${current.length} productos pendientes.`
                  : 'La lista no tiene productos pendientes.'
              }
            />
            <button
              type="submit"
              disabled={current.length === 0}
              className={`${MINOR} mt-3 w-full`}
            >
              Guardar plantilla
            </button>
          </form>
        )}
      </section>

      <div className={THUMB_ZONE_ABOVE_NAV}>
        <button type="button" onClick={onClose} className={PRIMARY}>
          Listo
        </button>
      </div>
    </div>
  )
}
