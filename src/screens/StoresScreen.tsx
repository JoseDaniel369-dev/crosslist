import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { renameStore, saveSectionOrder } from '../api/catalog'
import { MINOR } from '../components/buttons'
import { SectionOrderList } from '../components/SectionOrderList'
import { showUndoToast } from '../components/undoToast'
import { TextField } from '../components/TextField'
import { DEFAULT_SECTION_ORDER, type SectionId } from '../data/sections'
import { cleanName } from '../domain/members'
import { useApp } from '../state/app'
import { useShopSession } from '../state/shopSession'

/**
 * La tienda y el orden en que recorres sus secciones: es el orden del Modo
 * Objetivo. Lo cambia cualquier miembro y llega a todo el hogar.
 */
export function StoresScreen() {
  const hid = useApp((s) => s.householdId)
  const store = useApp((s) => s.store)
  const order = useShopSession((s) => s.sectionOrder)
  const [nameDraft, setNameDraft] = useState<string | null>(null)
  // El orden nuevo se ve al instante; se suelta en cuanto el servidor coincide con él.
  const [local, setLocal] = useState<SectionId[] | null>(null)
  if (local && local.join() === order.join()) setLocal(null)

  if (!hid) return null
  if (!store) {
    // La tienda del hogar se crea la primera vez que hay conexión con el servidor.
    return (
      <div className="pb-6">
        <h1 className="text-[28px] leading-tight font-extrabold">Tiendas</h1>
        <p className="mt-3 text-[17px] font-semibold text-ink-2">
          Tu tienda se está preparando. Si no aparece enseguida, comprueba la conexión: se crea la
          primera vez que hay red.
        </p>
      </div>
    )
  }
  const householdId = hid
  const storeId = store.id
  const shown = local ?? order
  const isDefault = shown.join() === DEFAULT_SECTION_ORDER.join()

  function commitName() {
    const clean = cleanName(nameDraft ?? '', 40)
    if (clean && clean !== store!.name) renameStore(householdId, storeId, clean)
    setNameDraft(null)
  }

  function saveOrder(next: SectionId[]) {
    setLocal(next)
    saveSectionOrder(householdId, storeId, next)
  }

  function resetOrder() {
    const previous = [...shown]
    saveOrder([...DEFAULT_SECTION_ORDER])
    showUndoToast({
      status: 'reordered',
      name: 'Orden habitual restablecido',
      onUndo: () => saveOrder(previous),
    })
  }

  return (
    <div className="pb-6">
      <h1 className="sr-only">Tiendas</h1>

      <TextField
        label="Nombre de la tienda"
        value={nameDraft ?? store.name}
        onChange={setNameDraft}
        onBlur={commitName}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        maxLength={40}
        enterKeyHint="done"
      />

      <h2 className="mt-8 text-[22px] leading-tight font-extrabold">Orden del recorrido</h2>
      <p className="mt-1 mb-4 text-[16px] font-semibold text-ink-2">
        Arrastra las secciones en el orden en que las recorres. El Modo Objetivo te llevará por él.
      </p>

      <SectionOrderList order={shown} onChange={saveOrder} />

      <button
        type="button"
        onClick={resetOrder}
        disabled={isDefault}
        className={`${MINOR} mt-5 w-full`}
      >
        <RotateCcw aria-hidden className="size-5" strokeWidth={2.5} />
        Orden habitual de un súper
      </button>
    </div>
  )
}
