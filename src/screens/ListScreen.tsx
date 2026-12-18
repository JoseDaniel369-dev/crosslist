import { Ban, Check, ClipboardPaste, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { addItems, deleteItems, editItem } from '../api/items'
import { rememberSection } from '../api/catalog'
import { AddItemField } from '../components/AddItemField'
import { Avatar } from '../components/Avatar'
import { MINOR } from '../components/buttons'
import { itemAmount } from '../components/itemText'
import { ItemEditor, type ItemChanges } from '../components/ItemEditor'
import { PastePanel } from '../components/PastePanel'
import { showUndoToast } from '../components/undoToast'
import { getSection, type SectionId } from '../data/sections'
import { normalizeName } from '../domain/normalize'
import { groupBySection } from '../domain/ordering'
import { parseList } from '../domain/parseList'
import { formatListText } from '../domain/shareText'
import type { Suggestion } from '../domain/suggest'
import type { Item, NewItem } from '../domain/types'
import { shareOrCopy } from '../lib/share'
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
  const ready = useShopSession((s) => s.ready)
  const items = useShopSession((s) => s.items)
  const order = useShopSession((s) => s.sectionOrder)

  const [query, setQuery] = useState('')
  const [pasting, setPasting] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)

  const { memory, suggestionsFor, add } = useAddItems(items)
  const suggestions = useMemo(() => suggestionsFor(query), [suggestionsFor, query])
  const groups = useMemo(() => groupBySection(items, order), [items, order])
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
          <div className="mt-3 flex gap-3">
            <button type="button" onClick={() => setPasting('')} className={`${MINOR} flex-1`}>
              <ClipboardPaste aria-hidden className="size-5" strokeWidth={2.5} />
              Pegar lista
            </button>
            {/* Siempre presente: si apareciera al llegar los productos, «Pegar lista» cambiaría de ancho. */}
            <button
              type="button"
              onClick={() => void share()}
              disabled={pendingCount === 0}
              className={`${MINOR} flex-1`}
            >
              <Share2 aria-hidden className="size-5" strokeWidth={2.5} />
              Compartir
            </button>
          </div>

          {ready && items.length === 0 && (
            <div className="mt-8">
              <h2 className="text-[24px] leading-tight font-extrabold">La lista está vacía</h2>
              <p className="mt-2 text-[17px] font-semibold text-ink-2">
                Escribe un producto arriba o pega la lista de WhatsApp: se clasifica sola por
                secciones del súper.
              </p>
            </div>
          )}

          {groups.map((group) => (
            <section key={group.sectionId} className="mt-6">
              <h2 className="flex items-baseline justify-between text-[19px] font-extrabold">
                {getSection(group.sectionId).name}
                <span className="text-[15px] font-bold text-ink-2 tabular-nums">
                  {group.items.length}
                </span>
              </h2>
              <ul className="mt-1">
                {group.items.map((item) => (
                  <ItemLine
                    key={item.id}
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
  item: Item
  open: boolean
  addedBy: { displayName: string; color: string } | undefined
  order: readonly SectionId[]
  onToggle: () => void
  onChange: (changes: ItemChanges) => void
  onDelete: () => void
}

/** Un producto: tachado en su sitio si ya está en el carro, con «No hay» escrito si no había. */
function ItemLine({ item, open, addedBy, order, onToggle, onChange, onDelete }: ItemLineProps) {
  const done = item.status === 'cart'
  const amount = itemAmount(item)
  return (
    <li className="border-t-[1.5px] border-rule">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-14 w-full items-center gap-3 py-2 pl-1 text-left transition-colors duration-120 ease-out active:bg-concourse-2"
      >
        <span aria-hidden className="grid size-6 shrink-0 place-items-center">
          {done ? (
            <Check className="size-6 text-cart-ink" strokeWidth={3} />
          ) : item.status === 'missing' ? (
            <Ban className="size-6 text-missing-ink" strokeWidth={2.75} />
          ) : (
            <span className="size-5 rounded-full border-[2px] border-outline" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={`block text-[18px] leading-snug font-bold ${done ? 'text-ink-2 line-through' : ''}`}
          >
            {item.name}
            {done && <span className="sr-only"> (en el carro)</span>}
          </span>
          {(amount || item.note || item.status === 'missing') && (
            <span className="block text-[15px] leading-snug font-semibold text-ink-2">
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
