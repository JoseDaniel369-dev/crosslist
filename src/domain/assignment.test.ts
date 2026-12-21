import { describe, expect, it } from 'vitest'
import { assignmentIsLive, inAssignment, splitSections } from './assignment'
import { MAX_TRIP_MS } from './pace'
import { describePresence, isShopping, PRESENCE_TTL_MS, type Session } from './presence'
import type { Item, SectionId } from './types'

const ORDER: SectionId[] = ['frutas-verduras', 'panaderia', 'lacteos-huevos', 'congelados', 'otros']
const pending = (sectionId: SectionId, n = 1) =>
  Array.from({ length: n }, () => ({ sectionId, status: 'pending' as Item['status'] }))

describe('splitSections', () => {
  it('with one person, everything for them in route order', () => {
    const items = [...pending('frutas-verduras', 3), ...pending('congelados', 2)]
    expect(splitSections(items, ORDER, 1)).toEqual([ORDER])
  })

  it('splits into contiguous stretches balanced by pending products', () => {
    const items = [
      ...pending('frutas-verduras', 4),
      ...pending('panaderia', 2),
      ...pending('lacteos-huevos', 4),
      ...pending('congelados', 2),
    ]
    const [first, second] = splitSections(items, ORDER, 2)
    // 12 products: 6 each → fruit + bakery | dairy + frozen (+ others).
    expect(first).toEqual(['frutas-verduras', 'panaderia'])
    expect(second).toEqual(['lacteos-huevos', 'congelados', 'otros'])
  })

  it('leaves no section without an owner, or repeated', () => {
    const items = [...pending('frutas-verduras', 5), ...pending('lacteos-huevos', 1)]
    const groups = splitSections(items, ORDER, 2)
    expect(groups.flat()).toEqual(ORDER)
    expect(new Set(groups.flat()).size).toBe(ORDER.length)
  })

  it('with more people than sections with products, only splits among the ones there are', () => {
    const items = [...pending('frutas-verduras'), ...pending('congelados')]
    expect(splitSections(items, ORDER, 5)).toHaveLength(2)
  })

  it('with no pending products everything stays in a single share', () => {
    expect(splitSections([], ORDER, 3)).toEqual([ORDER])
  })

  it('what is already crossed off does not count for balancing', () => {
    const items = [
      ...pending('frutas-verduras', 1),
      { sectionId: 'panaderia' as SectionId, status: 'cart' as Item['status'] },
      ...pending('lacteos-huevos', 1),
    ]
    const [a, b] = splitSections(items, ORDER, 2)
    expect(a).toContain('frutas-verduras')
    expect(b).toContain('lacteos-huevos')
  })
})

describe('inAssignment', () => {
  const items = [{ sectionId: 'panaderia' }, { sectionId: 'congelados' }] as const
  it('without a split, everything', () => {
    expect(inAssignment(items, [])).toHaveLength(2)
  })
  it('with a split, only my sections', () => {
    expect(inAssignment(items, ['congelados'])).toEqual([{ sectionId: 'congelados' }])
  })
})

describe('assignmentIsLive', () => {
  const now = 1_700_000_000_000
  it('valid during a trip and expires afterwards', () => {
    expect(assignmentIsLive(now - 60_000, now)).toBe(true)
    expect(assignmentIsLive(now - MAX_TRIP_MS - 1, now)).toBe(false)
    expect(assignmentIsLive(null, now)).toBe(false)
  })
})

describe('presence', () => {
  const now = 1_700_000_000_000
  const session = (over: Partial<Session> = {}): Session => ({
    uid: 'ana',
    storeId: 'principal',
    currentSectionId: 'lacteos-huevos',
    done: 5,
    total: 12,
    assignedSections: [],
    updatedAt: now - 60_000,
    ...over,
  })

  it('is shopping if it is recent and has products', () => {
    expect(isShopping(session(), now)).toBe(true)
    expect(isShopping(session({ updatedAt: now - PRESENCE_TTL_MS - 1 }), now)).toBe(false)
    expect(isShopping(session({ total: 0 }), now)).toBe(false)
    expect(isShopping(session({ updatedAt: null }), now)).toBe(false)
  })

  it('is described with the section and the progress', () => {
    expect(describePresence('Ana', session())).toBe('Ana está en Lácteos · 5/12')
    expect(describePresence('Ana', session({ currentSectionId: null }))).toBe(
      'Ana está comprando · 5/12',
    )
  })
})
