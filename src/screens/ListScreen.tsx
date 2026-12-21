import { Ban, Check, ClipboardPaste, Layers, Repeat2, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { addItems, deleteItems, editItem } from '../api/items'
import { rememberSection } from '../api/catalog'
import { AddItemField } from '../components/AddItemField'
import { Avatar } from '../components/Avatar'
import { BoardPlate } from '../components/BoardPlate'
import { TILE } from '../components/buttons'
import { itemAmount, itemPartialNote } from '../components/itemText'
import { ItemEditor, type ItemChanges } from '../components/ItemEditor'
import { FrequentPanel } from '../components/FrequentPanel'
import { PastePanel } from '../components/PastePanel'
import { SectionCode } from '../components/SectionCode'
import { TemplatesPanel } from '../components/TemplatesPanel'
import { TripPlanPanel } from '../components/TripPlanPanel'
import { showUndoToast } from '../components/undoToast'
import { getSection, type SectionId } from '../data/sections'
import { normalizeName } from '../domain/normalize'
import { groupBySection } from '../domain/ordering'
import { parseList } from '../domain/parseList'
import { formatListText } from '../domain/shareText'
import type { Suggestion } from '../domain/suggest'
import type { Item, NewItem } from '../domain/types'
import { shareOrCopy } from '../lib/share'
import { useActiveStore } from '../state/activeStore'
import { useApp } from '../state/app'
import { useShopSession } from '../state/shopSession'
import { useAddItems } from '../state/useAddItems'

function toDraft(item: Item): NewItem {
  return {
    name: item.name,
    normName: item.normName,
    qty: item.qty,
    unit: item.unit,
    note: item.note,
    sectionId: item.sectionId,
  }
}

export function ListScreen() {
  const uid = useApp((s) => s.uid)
  const hid = useApp((s) => s.householdId)
  const household = useApp((s) => s.household)
  const members = useApp((s) => s.members)
  const products = useApp((s) => s.products)
  const stores = useApp((s) => s.stores)
  const store = useApp((s) => s.store)
  const chooseStore = useActiveStore((s) => s.choose)
  const prices = useShopSession((s) => s.prices)
  const storeName = useShopSession((s) => s.storeName)
  const ready = useShopSession((s) => s.ready)
  const items = useShopSession((s) => s.items)
  const order = useShopSession((s) => s.sectionOrder)
  const ranks = useShopSession((s) => s.ranks)

  const [query, setQuery] = useState('')
  const [pasting, setPasting] = useState<string | null>(null)
  const [panel, setPanel] = useState<'frequent' | 'templates' | null>(null)
  const templates = useApp((s) => s.templates)
  const [editingId, setEditingId] = useState<string | null>(null)

  const { memory, suggestionsFor, add } = useAddItems(items)
  const suggestions = useMemo(() => suggestionsFor(query), [suggestionsFor, query])
  const groups = useMemo(() => groupBySection(items, order, ranks), [items, order, ranks])
  const memberById = useMemo(() => new Map(members.map((m) => [m.uid, m])), [members])

  if (!hid || !uid) return null
  const householdId = hid
  const userId = uid

  function submitText(text: string) {
    add(parseList(text))
    setQuery('')
  }

  function pick(s: Suggestion) {
    add([{ name: s.name, qty: null, unit: null }])
    setQuery('')
  }

  function confirmPaste(text: string) {
    add(parseList(text))
    setPasting(null)
  }

  function change(item: Item, changes: ItemChanges) {
    const patch: Parameters<typeof editItem>[2] = { ...changes }
    if (changes.name !== undefined) {
      const normName = normalizeName(changes.name)
      if (!normName) return
      patch.normName = normName
    }
    editItem(householdId, item.id, patch)
    if (changes.sectionId) {
      rememberSection(
        householdId,
        products.get(item.normName),
        item.normName,
        item.name,
        changes.sectionId,
      )
    }
  }

  function remove(item: Item) {
    deleteItems(householdId, [item.id])
    setEditingId(null)
    showUndoToast({
      status: 'removed',
      name: item.name,
      onUndo: () => addItems(householdId, userId, [toDraft(item)]),
    })
  }

  async function share() {
    const text = formatListText(
      items,
      order,
      `Lista de la compra · ${household?.name ?? ''}`.trim(),
    )
    const result = await shareOrCopy({ text })
    if (result === 'copied') toast('Lista copiada. Pégala en el chat.')
    if (result === 'failed') toast.error('No se ha podido compartir la lista.')
  }

  if (panel === 'frequent') {
    return (
      <FrequentPanel
        products={products.values()}
        items={items}
        onAdd={(parsed) => add(parsed)}
        onClose={() => setPanel(null)}
      />
    )
  }

  if (panel === 'templates') {
    return (
      <TemplatesPanel
        hid={householdId}
        templates={templates}
        items={items}
        onAdd={(parsed) => add(parsed)}
        onClose={() => setPanel(null)}
      />
    )
  }

  if (pasting !== null) {
    return (
      <PastePanel
        text={pasting}
        onText={setPasting}
        items={items}
        memory={memory}
        order={order}
        onConfirm={confirmPaste}
        onCancel={() => setPasting(null)}
      />
    )
  }

  const pendingCount = items.filter((it) => it.status === 'pending').length

  return (
    <div className="pb-6">
      <h1 className="sr-only">Lista de la compra</h1>

      <BoardPlate
        title={
          !ready
            ? 'Lista'
            : items.length === 0
              ? 'Lista vacía'
              : pendingCount === 0
                ? 'Todo en el carro'
                : 'Por comprar'
        }
        value={ready && pendingCount > 0 ? String(pendingCount) : undefined}
        label={
          !ready || items.length === 0
            ? 'Lista de la compra'
            : `${pendingCount} ${pendingCount === 1 ? 'producto' : 'productos'} por comprar`
        }
      />

      <div className="mt-3" />

      <AddItemField
        value={query}
        onChange={setQuery}
        onSubmit={submitText}
        suggestions={suggestions}
        onPick={pick}
        onPasteLines={(text) => {
          setQuery('')
          setPasting(text)
        }}
      />

      {!query.trim() && (
        <>
          <TripPlanPanel
            items={items}
            prices={prices}
            stores={stores}
            activeStoreId={store?.id ?? null}
            storeName={storeName}
            onChooseStore={chooseStore}
          />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setPasting('')} className={TILE}>
              <ClipboardPaste aria-hidden className="size-6" strokeWidth={2.5} />
              Pegar lista
            </button>
            {/* Always present: if it appeared when the products arrive, «Pegar lista» would change width. */}
            <button
              type="button"
              onClick={() => void share()}
              disabled={pendingCount === 0}
              className={TILE}
            >
              <Share2 aria-hidden className="size-6" strokeWidth={2.5} />
              Compartir
            </button>
            <button type="button" onClick={() => setPanel('frequent')} className={TILE}>
              <Repeat2 aria-hidden className="size-6" strokeWidth={2.5} />
              Lo de siempre
            </button>
            <button type="button" onClick={() => setPanel('templates')} className={TILE}>
              <Layers aria-hidden className="size-6" strokeWidth={2.5} />
              Plantillas
            </button>
          </div>

          {ready && items.length === 0 && (
            <div className="rise mt-8">
              <h2 className="text-[24px] leading-tight font-extrabold">La lista está vacía</h2>
              <p className="mt-2 text-[17px] font-semibold text-ink-2">
                Escribe un producto arriba o pega la lista de WhatsApp: se clasifica sola por
                secciones del súper.
              </p>
            </div>
          )}

          {groups.map((group, gi) => (
            <section key={group.sectionId} className="mt-6">
              <h2 className="flex items-center gap-2.5 text-[19px] font-extrabold">
                <SectionCode id={group.sectionId} />
                <span className="min-w-0 flex-1">{getSection(group.sectionId).name}</span>
                <span className="text-[15px] font-bold text-ink-2 tabular-nums">
                  {group.items.length}
                </span>
              </h2>
              <ul className="mt-1">
                {group.items.map((item, ii) => (
                  <ItemLine
                    key={item.id}
                    index={gi + ii}
                    item={item}
                    open={editingId === item.id}
                    addedBy={members.length > 1 ? memberById.get(item.addedBy) : undefined}
                    order={order}
                    onToggle={() => setEditingId(editingId === item.id ? null : item.id)}
                    onChange={(changes) => change(item, changes)}
                    onDelete={() => remove(item)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  )
}

interface ItemLineProps {
  /** Position used to stagger the row entrance. */
  index: number
  item: Item
  open: boolean
  addedBy: { displayName: string; color: string } | undefined
  order: readonly SectionId[]
  onToggle: () => void
  onChange: (changes: ItemChanges) => void
  onDelete: () => void
}

/** A product: crossed off in place if it is already in the cart, with «No hay» written if it was not available. */
function ItemLine({
  index,
  item,
  open,
  addedBy,
  order,
  onToggle,
  onChange,
  onDelete,
}: ItemLineProps) {
  const done = item.status === 'cart'
  // The cart mark only pops when the product goes into the cart with the screen open: on returning
  // to the tab, what was already in the cart appears still. Derived state, no effects.
  const [cart, setCart] = useState({ done, pop: false })
  if (cart.done !== done) setCart({ done, pop: done || cart.pop })
  const amount = [itemAmount(item), itemPartialNote(item)].filter(Boolean).join(' · ')
  return (
    <li
      className={`${index < 6 ? 'rise' : ''} border-t-[1.5px] border-rule`}
      style={{ '--i': index } as React.CSSProperties}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-14 w-full items-center gap-3 py-2 pl-1 text-left transition-colors duration-120 ease-out active:bg-concourse-2"
      >
        <span aria-hidden className="grid size-6 shrink-0 place-items-center">
          {done ? (
            <Check className={`${cart.pop ? 'pop' : ''}size-6 text-cart-ink`} strokeWidth={3} />
          ) : item.status === 'missing' ? (
            <Ban className="size-6 text-missing-ink" strokeWidth={2.75} />
          ) : (
            <span className="size-5 rounded-full border-[2px] border-outline" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={`block text-[18px] leading-snug font-bold [overflow-wrap:anywhere] line-through decoration-2 transition-[color,text-decoration-color] duration-150 ease-out motion-reduce:transition-none ${done ? 'text-ink-2 decoration-ink-2' : 'decoration-transparent'}`}
          >
            {item.name}
            {done && <span className="sr-only"> (en el carro)</span>}
          </span>
          {(amount || item.note || item.status === 'missing') && (
            <span className="block text-[15px] leading-snug font-semibold [overflow-wrap:anywhere] text-ink-2">
              {item.status === 'missing' && (
                <span className="font-extrabold text-missing-ink">No hay · </span>
              )}
              {[amount, item.note].filter(Boolean).join(' · ')}
            </span>
          )}
        </span>
        {addedBy && <Avatar name={addedBy.displayName} color={addedBy.color} size={28} />}
      </button>
      {open && (
        <ItemEditor
          item={item}
          order={order}
          onChange={onChange}
          onDelete={onDelete}
          onClose={onToggle}
        />
      )}
    </li>
  )
}
