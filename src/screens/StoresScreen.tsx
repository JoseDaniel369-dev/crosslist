import { BoardPlate } from '../components/BoardPlate'
import { Plus, RotateCcw, Route, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  createStore,
  deleteStore,
  renameStore,
  saveSectionOrder,
  DEFAULT_STORE_NAME,
} from '../api/catalog'
import { MINOR } from '../components/buttons'
import { SectionOrderList } from '../components/SectionOrderList'
import { StorePicker } from '../components/StorePicker'
import { showUndoToast } from '../components/undoToast'
import { TextField } from '../components/TextField'
import { DEFAULT_SECTION_ORDER, type SectionId } from '../data/sections'
import { suggestSectionOrder } from '../domain/learning'
import { cleanName } from '../domain/members'
import { canAddStore, canDeleteStore, uniqueStoreName } from '../domain/stores'
import { useActiveStore } from '../state/activeStore'
import { useApp } from '../state/app'
import { useShopSession } from '../state/shopSession'

/**
 * The household's stores and the order you walk each one in: it is the target mode order.
 * Any member can change it and it reaches the whole household; the active store is per device.
 */
export function StoresScreen() {
  const hid = useApp((s) => s.householdId)
  const stores = useApp((s) => s.stores)
  const store = useApp((s) => s.store)
  const products = useApp((s) => s.products)
  const choose = useActiveStore((s) => s.choose)
  const order = useShopSession((s) => s.sectionOrder)
  const [nameDraft, setNameDraft] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [newError, setNewError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  // The new order shows instantly; it is released as soon as the server matches it.
  const [local, setLocal] = useState<SectionId[] | null>(null)
  if (local && local.join() === order.join()) setLocal(null)

  const shown = local ?? order
  // What was learned from your trips: only what has a position at this store counts.
  const learned = useMemo(() => {
    if (!store) return [...shown]
    const ranked = [...products.values()].map((p) => ({
      sectionId: p.sectionId,
      rank: p.rank[store.id],
    }))
    return suggestSectionOrder(shown, ranked)
  }, [products, store, shown])

  if (!hid) return null
  if (!store) {
    // The household store is created the first time there is a connection to the server.
    return (
      <div className="pb-6">
        <BoardPlate asHeading title="Tiendas" />
        <p className="mt-3 text-[17px] font-semibold text-ink-2">
          Tu tienda se está preparando. Si no aparece enseguida, comprueba la conexión: se crea la
          primera vez que hay red.
        </p>
      </div>
    )
  }
  const householdId = hid
  const storeId = store.id
  const isDefault = shown.join() === DEFAULT_SECTION_ORDER.join()
  const hasLearned = learned.join() !== shown.join()

  function commitName() {
    const clean = cleanName(nameDraft ?? '', 40)
    if (clean && clean !== store!.name) renameStore(householdId, storeId, clean)
    setNameDraft(null)
  }

  function saveOrder(next: SectionId[]) {
    setLocal(next)
    saveSectionOrder(householdId, storeId, next)
  }

  function changeOrder(next: SectionId[], label: string) {
    const previous = [...shown]
    saveOrder(next)
    showUndoToast({ status: 'reordered', name: label, onUndo: () => saveOrder(previous) })
  }

  function addStore() {
    const clean = cleanName(newName, 40)
    if (!clean) {
      setNewError('Pon un nombre a la tienda.')
      return
    }
    // The new store starts with the current one's order: almost all supermarkets are alike.
    const id = createStore(householdId, uniqueStoreName(clean, stores), shown)
    choose(id)
    setNewName('')
    setNewError(null)
    setNameDraft(null)
  }

  function removeStore() {
    // The active one becomes the usual one: `pickActiveStore` already resolves it when this one disappears.
    choose(null)
    deleteStore(householdId, storeId, products)
    setDeleting(false)
  }

  return (
    <div className="pb-6">
      <BoardPlate asHeading title="Tiendas" />
      <div className="mt-3" />

      <StorePicker stores={stores} activeId={storeId} onChange={choose} />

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
        className="mt-5"
      />

      <h2 className="mt-8 text-[22px] leading-tight font-extrabold">Orden del recorrido</h2>
      <p className="mt-1 mb-4 text-[16px] font-semibold text-ink-2">
        Arrastra las secciones en el orden en que las recorres en {store.name}. El Modo Objetivo te
        llevará por él.
      </p>

      <SectionOrderList order={shown} onChange={saveOrder} />

      <div className="mt-5 flex flex-col gap-3">
        {hasLearned && (
          <button
            type="button"
            onClick={() => changeOrder(learned, 'Orden según tus compras')}
            className={`${MINOR} w-full`}
          >
            <Route aria-hidden className="size-5" strokeWidth={2.5} />
            Ajustar a tu recorrido real
          </button>
        )}
        <button
          type="button"
          onClick={() => changeOrder([...DEFAULT_SECTION_ORDER], 'Orden habitual restablecido')}
          disabled={isDefault}
          className={`${MINOR} w-full`}
        >
          <RotateCcw aria-hidden className="size-5" strokeWidth={2.5} />
          Orden habitual de un súper
        </button>
      </div>
      {hasLearned && (
        <p className="mt-2 text-[14px] leading-snug font-semibold text-ink-2">
          Según el orden en que metes los productos al carro, esta tienda se recorre distinto de
          como la tienes ordenada.
        </p>
      )}

      <section className="mt-8 border-t-[1.5px] border-rule pt-6">
        <h2 className="text-[22px] leading-tight font-extrabold">Otra tienda</h2>
        {canAddStore(stores) ? (
          <form
            className="mt-3"
            onSubmit={(e) => {
              e.preventDefault()
              addStore()
            }}
          >
            <TextField
              label="Nombre de la nueva tienda"
              value={newName}
              onChange={(v) => {
                setNewName(v)
                setNewError(null)
              }}
              error={newError}
              maxLength={40}
              enterKeyHint="done"
              placeholder={DEFAULT_STORE_NAME}
              hint="Cada tienda guarda su orden de secciones y sus precios."
            />
            <button type="submit" className={`${MINOR} mt-3 w-full`}>
              <Plus aria-hidden className="size-5" strokeWidth={2.75} />
              Añadir tienda
            </button>
          </form>
        ) : (
          <p className="mt-2 text-[16px] font-semibold text-ink-2">
            Ya tienes el máximo de tiendas. Borra alguna para añadir otra.
          </p>
        )}
      </section>

      <section className="mt-8 border-t-[1.5px] border-rule pt-6">
        {!canDeleteStore(stores) ? (
          <p className="text-[15px] leading-snug font-semibold text-ink-2">
            Es la única tienda del hogar, así que no se puede borrar. Añade otra si quieres
            cambiarla.
          </p>
        ) : !deleting ? (
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className={`${MINOR} w-full text-missing-ink`}
          >
            <Trash2 aria-hidden className="size-5" strokeWidth={2.5} />
            Borrar «{store.name}»
          </button>
        ) : (
          <div
            role="group"
            aria-label="Confirmar borrado de la tienda"
            className="flex flex-col gap-3"
          >
            <p className="text-[16px] leading-snug font-bold">
              ¿Borrar «{store.name}»? Se pierden su orden y los precios que apuntaste en ella para
              todo el hogar. Tus compras pasadas se conservan.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleting(false)}
                className={`${MINOR} min-w-0! flex-1`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={removeStore}
                className={`${MINOR} min-w-0! flex-1 border-missing-ink text-missing-ink`}
              >
                Sí, borrar
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
