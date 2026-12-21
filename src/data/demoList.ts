/**
 * Sample list: SYNTHETIC DATA for the onboarding and for development.
 * Prices are approximate and made up, not from any real chain.
 */
import { normalizeName } from '../domain/normalize'
import type { Item, SectionId } from '../domain/types'

interface DemoEntry {
  name: string
  sectionId: SectionId
  qty?: number
  unit?: string
  note?: string
  /** Last "remembered" unit price, in cents. */
  lastPriceCents?: number
}

const ENTRIES: DemoEntry[] = [
  { name: 'Plátanos de Canarias', sectionId: 'frutas-verduras', unit: '1 kg', lastPriceCents: 189 },
  { name: 'Tomates pera', sectionId: 'frutas-verduras', unit: '1 kg', lastPriceCents: 145 },
  { name: 'Aguacates', sectionId: 'frutas-verduras', qty: 2, lastPriceCents: 99 },
  { name: 'Pan de barra', sectionId: 'panaderia', qty: 2, lastPriceCents: 60 },
  { name: 'Pechuga de pollo', sectionId: 'carne-pescado', unit: 'bandeja', lastPriceCents: 480 },
  {
    name: 'Jamón cocido',
    sectionId: 'carne-pescado',
    note: 'en lonchas finas',
    lastPriceCents: 215,
  },
  {
    name: 'Leche entera',
    sectionId: 'lacteos-huevos',
    qty: 2,
    unit: 'brik 1 L',
    lastPriceCents: 115,
  },
  { name: 'Huevos L', sectionId: 'lacteos-huevos', unit: 'docena', lastPriceCents: 235 },
  { name: 'Yogur griego', sectionId: 'lacteos-huevos', qty: 4, lastPriceCents: 52 },
  { name: 'Garbanzos', sectionId: 'despensa', unit: 'bote', lastPriceCents: 85 },
  { name: 'Arroz redondo', sectionId: 'despensa', unit: '1 kg', lastPriceCents: 129 },
  {
    name: 'Aceite de oliva',
    sectionId: 'despensa',
    unit: '1 L',
    note: 'virgen extra',
    lastPriceCents: 875,
  },
  { name: 'Café molido', sectionId: 'desayuno-dulces', lastPriceCents: 349 },
  { name: 'Agua mineral', sectionId: 'bebidas', qty: 6, unit: 'botella 1,5 L', lastPriceCents: 32 },
  { name: 'Detergente', sectionId: 'limpieza', lastPriceCents: 595 },
  { name: 'Papel higiénico', sectionId: 'higiene', unit: '12 rollos', lastPriceCents: 450 },
  { name: 'Guisantes', sectionId: 'congelados', unit: 'bolsa', lastPriceCents: 135 },
  { name: 'Helado de turrón', sectionId: 'congelados', lastPriceCents: 299 },
]

export function createDemoItems(now = Date.now()): Item[] {
  return ENTRIES.map((e, i) => ({
    id: `demo-${i}`,
    name: e.name,
    normName: normalizeName(e.name),
    qty: e.qty ?? null,
    unit: e.unit ?? null,
    note: e.note ?? null,
    sectionId: e.sectionId,
    status: 'pending',
    priceCents: null,
    qtyInCart: null,
    addedBy: 'demo',
    addedAt: now + i,
    checkedAt: null,
    checkedBy: null,
  }))
}

/** Last remembered prices by normalized name (simulates the household's memory). */
export function createDemoPrices(): Record<string, number> {
  return Object.fromEntries(
    ENTRIES.filter((e) => e.lastPriceCents != null).map((e) => [
      normalizeName(e.name),
      e.lastPriceCents!,
    ]),
  )
}
