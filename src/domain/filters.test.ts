import { describe, expect, it } from 'vitest'
import { laneAges, medianOf } from './filters'
import { activeFilterCount, ageDays, createdAgeDays, decodeViewSnapshot, encodeViewSnapshot, filtersFromParam, hasActiveFilters, isDueSoon, isOverdue, lastUpdatedAt, matchesFilters, NO_FILTERS, parseDay, quickFilterActive, sameFilters, sameSavedView, savedFiltersForBoard, snapshotOfSavedView, snapshotOfView, toggleQuickFilter, updatedAgeDays, type CardFilters, type SavedFilter, type ViewConfiguration, type ViewSnapshot } from './filters'
import { initiativeScope } from './filters'
import type { Edge, Item, Lane, Placement } from './types'
import type { Graph } from './derive'


const card = (patch: Partial<Item> = {}): Item => ({ id: 'x', title: 'X', typeId: 't-story', createdAt: 0, ...patch })
const with_ = (patch: Partial<CardFilters>): CardFilters => ({ ...NO_FILTERS, ...patch })
/** A local 'YYYY-MM-DD' some days from a base date, so boundaries are stated in days. */
const day = (offset: number, from = Date.now()) => {
  const d = new Date(from)
  d.setDate(d.getDate() + offset)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}
// A fixed afternoon in the middle of a month: neither daylight-saving drift nor a midnight
// roll-over can move the boundaries these tests pin.
const NOON = new Date(2026, 3, 15, 12).getTime()

describe('card filters', () => {
  it('matches everything when no filter is active', () => {
    expect(hasActiveFilters(NO_FILTERS)).toBe(false)
    expect(matchesFilters(card(), NO_FILTERS, false)).toBe(true)
  })

  it('filters by card type', () => {
    const f = with_({ typeIds: ['t-bug'] })
    expect(matchesFilters(card({ typeId: 't-bug' }), f, false)).toBe(true)
    expect(matchesFilters(card({ typeId: 't-story' }), f, false)).toBe(false)
  })

  it('filters blocked, unassigned and overdue', () => {
    expect(matchesFilters(card({ blocked: true }), with_({ blocked: true }), false)).toBe(true)
    expect(matchesFilters(card(), with_({ blocked: true }), false)).toBe(false)

    expect(matchesFilters(card(), with_({ unassigned: true }), false)).toBe(true)
    expect(matchesFilters(card({ assignees: ['MB'] }), with_({ unassigned: true }), false)).toBe(false)

    const past = card({ dueDate: '2000-01-01' })
    const future = card({ dueDate: '2999-01-01' })
    expect(matchesFilters(past, with_({ overdue: true }), false)).toBe(true)
    expect(matchesFilters(future, with_({ overdue: true }), false)).toBe(false)
    // A resolved card is never overdue.
    expect(matchesFilters(past, with_({ overdue: true }), true)).toBe(false)
  })

  it('filters late start from the plan and the card’s stage', () => {
    const f = with_({ lateStart: true })
    const late = card({ targetStartDate: day(-1, NOON) })
    expect(matchesFilters(late, f, false, NOON, undefined, undefined, 'notStarted')).toBe(true)
    expect(matchesFilters(late, f, false, NOON, undefined, undefined, 'backlog')).toBe(true)
    // A card that has begun is not late, and one whose start is ahead is not either.
    expect(matchesFilters(late, f, false, NOON, undefined, undefined, 'inProgress')).toBe(false)
    expect(matchesFilters(card({ targetStartDate: day(1, NOON) }), f, false, NOON, undefined, undefined, 'notStarted')).toBe(false)
    // The date is the plan, not the promise.
    expect(matchesFilters(card({ dueDate: '2000-01-01' }), f, false, NOON, undefined, undefined, 'notStarted')).toBe(false)
  })

  it('filters unowned work: in progress and nobody assigned', () => {
    const f = with_({ unowned: true })
    expect(matchesFilters(card(), f, false, NOON, undefined, undefined, 'inProgress')).toBe(true)
    expect(matchesFilters(card({ assignees: ['MB'] }), f, false, NOON, undefined, undefined, 'inProgress')).toBe(false)
    expect(matchesFilters(card(), f, false, NOON, undefined, undefined, 'notStarted')).toBe(false)
    expect(matchesFilters(card(), f, false, NOON, undefined, undefined, 'backlog')).toBe(false)
  })

  it('combines categories with AND', () => {
    const f = with_({ blocked: true, unassigned: true })
    expect(matchesFilters(card({ blocked: true, assignees: ['MB'] }), f, false)).toBe(false)
    expect(matchesFilters(card({ blocked: true }), f, false)).toBe(true)
  })

  it('filters by assignee, as a union within the category', () => {
    const f = with_({ assigneeIds: ['u-1', 'u-2'] })
    expect(matchesFilters(card({ assignees: ['u-2'] }), f, false)).toBe(true)
    expect(matchesFilters(card({ assignees: ['u-9'] }), f, false)).toBe(false)
    expect(matchesFilters(card(), f, false)).toBe(false)
    // "Unassigned" is a pseudo-entry in the same list, so it composes as a union with the
    // picked people rather than standing apart as a second switch.
    const both = with_({ assigneeIds: ['u-1'], unassigned: true })
    expect(matchesFilters(card({ assignees: ['u-1'] }), both, false)).toBe(true)
    expect(matchesFilters(card(), both, false)).toBe(true)
    expect(matchesFilters(card({ assignees: ['u-9'] }), both, false)).toBe(false)
    // On its own it is still "only the ownerless cards".
    expect(matchesFilters(card(), with_({ unassigned: true }), false)).toBe(true)
    expect(matchesFilters(card({ assignees: ['MB'] }), with_({ unassigned: true }), false)).toBe(false)
  })

  it('filters by priority, and a card with none matches no selection', () => {
    const f = with_({ priorities: ['urgent', 'high'] })
    expect(matchesFilters(card({ priority: 'high' }), f, false)).toBe(true)
    expect(matchesFilters(card({ priority: 'low' }), f, false)).toBe(false)
    expect(matchesFilters(card(), f, false)).toBe(false)
  })

  it('filters by time in lane, and excludes cards whose age is unknown', () => {
    const f = with_({ minAgeDays: 7 })
    expect(matchesFilters(card(), f, false, Date.now(), 7)).toBe(true)
    expect(matchesFilters(card(), f, false, Date.now(), 6)).toBe(false)
    // Unknown age is not "old enough": it is unknown, so it is not claimed.
    expect(matchesFilters(card(), f, false, Date.now(), undefined)).toBe(false)
    // No age filter means age is irrelevant.
    expect(matchesFilters(card(), NO_FILTERS, false, Date.now(), undefined)).toBe(true)
  })

  it('filters by date created, in whole days since the creation stamp', () => {
    const f = with_({ minCreatedDays: 7 })
    expect(matchesFilters(card({ createdAt: NOON - 10 * 86_400_000 }), f, false, NOON)).toBe(true)
    expect(matchesFilters(card({ createdAt: NOON - 7 * 86_400_000 }), f, false, NOON)).toBe(true)
    expect(matchesFilters(card({ createdAt: NOON - 6 * 86_400_000 }), f, false, NOON)).toBe(false)
    expect(matchesFilters(card({ createdAt: NOON - 3 * 86_400_000 }), with_({ minCreatedDays: 14 }), false, NOON)).toBe(false)
    expect(createdAgeDays(card({ createdAt: NOON - 10 * 86_400_000 }), NOON)).toBe(10)
    // A missing or unusable stamp is not claimed as old enough.
    expect(matchesFilters(card({ createdAt: Number.NaN }), f, false, NOON)).toBe(false)
    expect(matchesFilters(card(), NO_FILTERS, false, NOON)).toBe(true)
  })

  it('filters by last updated, in whole days since the latest recorded change', () => {
    const at = NOON - 10 * 86_400_000
    const f = with_({ minUpdatedDays: 7 })
    expect(matchesFilters(card({ createdAt: NOON - 30 * 86_400_000, updatedAt: at }), f, false, NOON)).toBe(true)
    expect(matchesFilters(card({ createdAt: NOON - 30 * 86_400_000, updatedAt: NOON - 7 * 86_400_000 }), f, false, NOON)).toBe(true)
    expect(matchesFilters(card({ createdAt: NOON - 30 * 86_400_000, updatedAt: NOON - 6 * 86_400_000 }), f, false, NOON)).toBe(false)
    expect(updatedAgeDays(card({ updatedAt: at }), NOON)).toBe(10)

    // A card written before the stamp existed reads its newest history entry, resolution or filing.
    expect(
      updatedAgeDays(
        card({
          createdAt: NOON - 30 * 86_400_000,
          log: [{ id: 'l1', at: NOON - 12 * 86_400_000, kind: 'created' }, { id: 'l2', at: at, kind: 'edited' }],
        }),
        NOON,
      ),
    ).toBe(10)
    expect(updatedAgeDays(card({ createdAt: at }), NOON)).toBe(10)
    expect(updatedAgeDays(card({ createdAt: at, resolvedAt: NOON - 2 * 86_400_000 }), NOON)).toBe(2)
    expect(lastUpdatedAt(card({ updatedAt: at, createdAt: NOON }))).toBe(at)
    // A malformed explicit stamp is unknown, not silently replaced by another day.
    expect(matchesFilters(card({ createdAt: NOON - 30 * 86_400_000, updatedAt: Number.NaN }), f, false, NOON)).toBe(false)
    expect(matchesFilters(card(), NO_FILTERS, false, NOON)).toBe(true)
  })

  it('ageDays reads the placement, and says nothing when the stamp is missing', () => {
    const day = 86_400_000
    const now = 1_000 * day
    expect(ageDays({ id: 'p', boardId: 'b', itemId: 'i', laneId: 'l', laneEnteredAt: now - 3 * day }, now)).toBe(3)
    expect(ageDays({ id: 'p', boardId: 'b', itemId: 'i', laneId: 'l' }, now)).toBeUndefined()
    expect(ageDays(undefined, now)).toBeUndefined()
  })

  it('combines dimensions with AND', () => {
    const f = with_({ priorities: ['urgent'], assigneeIds: ['u-1'], minAgeDays: 7, blocked: true })
    const good = card({ priority: 'urgent', assignees: ['u-1'], blocked: true })
    expect(matchesFilters(good, f, false, Date.now(), 10)).toBe(true)
    expect(matchesFilters(good, f, false, Date.now(), 1)).toBe(false)
    expect(matchesFilters({ ...good, blocked: false }, f, false, Date.now(), 10)).toBe(false)
    expect(matchesFilters({ ...good, priority: 'low' }, f, false, Date.now(), 10)).toBe(false)
  })

  it('reads a ?filters= parameter, so a narrowed board can be linked', () => {
    expect(filtersFromParam(null)).toBeUndefined()
    expect(filtersFromParam('')).toBeUndefined()

    expect(filtersFromParam('blocked,overdue,latestart,unowned')).toMatchObject({ blocked: true, overdue: true, lateStart: true, unowned: true, unassigned: false })
    expect(filtersFromParam('priority:urgent,priority:high,assignee:u-1,age:7,created:14,updated:30')).toMatchObject({
      priorities: ['urgent', 'high'],
      assigneeIds: ['u-1'],
      minAgeDays: 7,
      minCreatedDays: 14,
      minUpdatedDays: 30,
    })
    // Repeats collapse rather than duplicating.
    expect(filtersFromParam('assignee:u-1,assignee:u-1')!.assigneeIds).toEqual(['u-1'])
    // Unknown tokens and malformed values are ignored, not guessed at.
    expect(filtersFromParam('nonsense,age:soon,priority:,created:later,updated:never')).toMatchObject({ priorities: [] })
    expect(filtersFromParam('nonsense,age:soon')!.minAgeDays).toBeUndefined()
    expect(filtersFromParam('age:0,created:0,updated:0')!.minCreatedDays).toBeUndefined()
    expect(filtersFromParam('age:0,created:0,updated:0')!.minUpdatedDays).toBeUndefined()
    // Case is not part of the contract.
    expect(filtersFromParam('BLOCKED,Priority:Urgent')).toMatchObject({ blocked: true, priorities: ['urgent'] })
  })

  it('counts active filter categories', () => {
    expect(activeFilterCount(NO_FILTERS)).toBe(0)
    expect(activeFilterCount(with_({ typeIds: ['a', 'b'] }))).toBe(1)
    expect(activeFilterCount(with_({ typeIds: ['a'], blocked: true, overdue: true }))).toBe(3)
    expect(activeFilterCount(with_({ lateStart: true }))).toBe(1)
    expect(activeFilterCount(with_({ unowned: true }))).toBe(1)
    expect(activeFilterCount(with_({ assigneeIds: ['u-1'], priorities: ['high'], minAgeDays: 7 }))).toBe(3)
    expect(activeFilterCount(with_({ minCreatedDays: 14 }))).toBe(1)
    expect(activeFilterCount(with_({ minUpdatedDays: 14 }))).toBe(1)
  })

  it('isOverdue needs a past due date and an open card', () => {
    expect(isOverdue(card({ dueDate: '2000-01-01' }), false)).toBe(true)
    expect(isOverdue(card({ dueDate: '2000-01-01' }), true)).toBe(false)
    expect(isOverdue(card(), false)).toBe(false)
    expect(isOverdue(card({ dueDate: '2999-01-01' }), false)).toBe(false)
    // The target window is the plan, not the promise: a window that has passed is not "overdue".
    expect(isOverdue(card({ targetEndDate: '2000-01-01' }), false)).toBe(false)
  })

  it('isDueSoon is a due date within the next seven days, boundary included', () => {
    // Seven days counting today: the sixth day ahead is in, and neither the seventh nor
    // the eighth makes it — the window does not stretch past the week it names.
    expect(isDueSoon(card({ dueDate: day(0, NOON) }), false, NOON)).toBe(true)
    expect(isDueSoon(card({ dueDate: day(6, NOON) }), false, NOON)).toBe(true)
    expect(isDueSoon(card({ dueDate: day(7, NOON) }), false, NOON)).toBe(false)
    expect(isDueSoon(card({ dueDate: day(8, NOON) }), false, NOON)).toBe(false)
    // A date already past belongs to overdue, not due soon — and the two never double-count.
    expect(isDueSoon(card({ dueDate: day(-1, NOON) }), false, NOON)).toBe(false)
    // A done card has no due date, and neither does a card with no due date at all.
    expect(isDueSoon(card({ dueDate: day(2, NOON) }), true, NOON)).toBe(false)
    expect(isDueSoon(card(), false, NOON)).toBe(false)
    // The target window is not a promise and never makes a card due.
    expect(isDueSoon(card({ targetEndDate: day(2, NOON) }), false, NOON)).toBe(false)
    // In the matcher itself, so the panel's toggle and the ?filters= token share one truth.
    expect(matchesFilters(card({ dueDate: day(3, NOON) }), with_({ dueSoon: true }), false, NOON)).toBe(true)
    expect(matchesFilters(card({ dueDate: day(10, NOON) }), with_({ dueSoon: true }), false, NOON)).toBe(false)
  })

  it('narrows by text over the title and the description, case-insensitively', () => {
    expect(matchesFilters(card({ title: 'Rework the Login Flow' }), with_({ text: ' login ' }), false)).toBe(true)
    expect(matchesFilters(card({ description: 'The telemetry rollout notes' }), with_({ text: 'Telemetry' }), false)).toBe(true)
    expect(matchesFilters(card({ description: 'The telemetry rollout notes' }), with_({ text: 'payments' }), false)).toBe(false)
    // Whitespace narrows nothing, exactly as it counts nothing.
    expect(matchesFilters(card(), with_({ text: '\t' }), false)).toBe(true)
    expect(activeFilterCount(with_({ text: '' }))).toBe(0)
    expect(activeFilterCount(with_({ text: 'flow' }))).toBe(1)
  })

  it('sameFilters compares the narrowing, not the order a list was built in', () => {
    expect(sameFilters(with_({ assigneeIds: ['a', 'b'] }), with_({ assigneeIds: ['b', 'a'] }))).toBe(true)
    expect(sameFilters(with_({ dueSoon: true }), NO_FILTERS)).toBe(false)
    expect(sameFilters(with_({ lateStart: true }), NO_FILTERS)).toBe(false)
    expect(sameFilters(with_({ unowned: true }), NO_FILTERS)).toBe(false)
    expect(sameFilters(with_({ minCreatedDays: 7 }), with_({ minCreatedDays: 7 }))).toBe(true)
    expect(sameFilters(with_({ minCreatedDays: 7 }), with_({ minCreatedDays: 14 }))).toBe(false)
    expect(sameFilters(with_({ minCreatedDays: 7 }), NO_FILTERS)).toBe(false)
    expect(sameFilters(with_({ minUpdatedDays: 7 }), with_({ minUpdatedDays: 7 }))).toBe(true)
    expect(sameFilters(with_({ minUpdatedDays: 7 }), with_({ minUpdatedDays: 14 }))).toBe(false)
    // Whitespace in a text query is no narrowing, so neither is having it saved.
    expect(sameFilters(with_({ text: ' ' }), NO_FILTERS)).toBe(true)
    expect(sameFilters(with_({ text: 'x' }), with_({}))).toBe(false)
  })

  it('shows a saved preset on its own board and shared legacy presets everywhere', () => {
    const saved = [
      { id: 'one', name: 'Atlas only', boardId: 'b-atlas', filters: with_({ blocked: true }) },
      { id: 'two', name: 'Nova only', boardId: 'b-nova', filters: with_({ overdue: true }) },
      { id: 'three', name: 'Shared', filters: NO_FILTERS },
    ]
    expect(savedFiltersForBoard(saved, 'b-atlas').map((s) => s.name)).toEqual(['Atlas only', 'Shared'])
    expect(savedFiltersForBoard(saved, 'b-nova').map((s) => s.name)).toEqual(['Nova only', 'Shared'])
  })

  it('parses a day without a timezone shift', () => {
    const d = parseDay('2026-03-01')!
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(2)
    expect(d.getDate()).toBe(1)
    expect(parseDay(undefined)).toBeUndefined()
  })
})

describe('column age', () => {
  const day = 86_400_000
  const now = 1_000 * day
  // A column with a cell inside it: work in a cell ages for the column that holds it.
  const lanes: Lane[] = [
    { id: 'col', boardId: 'b', parentId: null, order: 0, name: 'In Progress', flowId: 'f', stage: 'inProgress' },
    { id: 'cell', boardId: 'b', parentId: 'col', order: 0, name: 'A', flowId: 'f', stage: 'inProgress' },
    { id: 'other', boardId: 'b', parentId: null, order: 1, name: 'Done', flowId: 'f', stage: 'done' },
  ]
  const place = (id: string, lane: string, agoDays?: number): Placement => ({
    id,
    boardId: 'b',
    itemId: id,
    laneId: lane,
    ...(agoDays === undefined ? {} : { laneEnteredAt: now - agoDays * day }),
  })

  it('reads every placement under a lane, cells included, stampless ones skipped', () => {
    const placements = [place('p1', 'cell', 10), place('p2', 'col', 2), place('p3', 'col'), place('p4', 'other', 99)]
    const ages = laneAges(lanes, placements, 'col', now)
    expect(ages.slice().sort((a, b) => a - b)).toEqual([2, 10])
  })

  it('medians the middle day, averaging the two middle ones for an even count', () => {
    expect(medianOf([])).toBeUndefined()
    expect(medianOf([9])).toBe(9)
    expect(medianOf([10, 2])).toBe(6)
    expect(medianOf([9, 1, 2, 2, 11])).toBe(2)
    expect(medianOf([10, 4, 2, 8])).toBe(6)
  })

  it('an initiative filter narrows to the work under it, however deep', () => {
    const edge = (from: string, to: string): Edge => ({ id: `${from}-${to}`, kind: 'decomposition', from, to })
    const graph: Graph = {
      items: [
        card({ id: 'init-a', typeId: 't-initiative' }),
        card({ id: 'init-b', typeId: 't-initiative' }),
        card({ id: 'epic', typeId: 't-epic' }),
        card({ id: 'leaf' }),
      ],
      edges: [edge('init-a', 'init-b'), edge('init-b', 'epic'), edge('epic', 'leaf')],
      links: [],
      placements: [],
      lanes: [],
    }
    const scope = (id: string) => initiativeScope(with_({ initiativeId: id }), graph)

    // The initiative, its child initiative, and the work two levels below it.
    expect([...scope('init-a')!].sort()).toEqual(['epic', 'init-a', 'init-b', 'leaf'])
    expect(matchesFilters(graph.items[3], with_({ initiativeId: 'init-a' }), false, Date.now(), undefined, scope('init-a'))).toBe(true)
    expect(matchesFilters(graph.items[0], with_({ initiativeId: 'init-a' }), false, Date.now(), undefined, scope('init-a'))).toBe(true)

    // Someone else's work is out of it — an initiative filter is not a text match.
    expect(matchesFilters(graph.items[3], with_({ initiativeId: 'init-b' }), false, Date.now(), undefined, scope('init-b'))).toBe(true)
    expect(matchesFilters(graph.items[0], with_({ initiativeId: 'init-b' }), false, Date.now(), undefined, scope('init-b'))).toBe(false)
    expect(matchesFilters(card({ id: 'outside' }), with_({ initiativeId: 'init-a' }), false, Date.now(), undefined, scope('init-a'))).toBe(false)

    // With nothing to narrow to it matches nothing, not everything: a filter that quietly
    // stops filtering is the one failure nobody would notice.
    expect(matchesFilters(graph.items[3], with_({ initiativeId: 'init-a' }), false)).toBe(false)
    expect(initiativeScope(NO_FILTERS, graph)).toBeUndefined()
    // An unknown initiative narrows to itself and nothing else.
    expect([...scope('gone')!]).toEqual(['gone'])
  })

  it('an initiative filter is one active filter, and part of a preset\'s identity', () => {
    expect(activeFilterCount(with_({ initiativeId: 'init-a' }))).toBe(1)
    expect(hasActiveFilters(with_({ initiativeId: 'init-a' }))).toBe(true)
    expect(sameFilters(with_({ initiativeId: 'init-a' }), with_({ initiativeId: 'init-a' }))).toBe(true)
    expect(sameFilters(with_({ initiativeId: 'init-a' }), with_({ initiativeId: 'init-b' }))).toBe(false)
    expect(sameFilters(with_({ initiativeId: 'init-a' }), NO_FILTERS)).toBe(false)
    // It composes with the rest, like every other category.
    const both = with_({ initiativeId: 'init-a', blocked: true })
    expect(activeFilterCount(both)).toBe(2)
  })
})

/** Remove comments so a documentation sentence cannot look like an import declaration. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

/** Relative import specifiers that survive TypeScript's type erasure. */
function runtimeSpecifiers(source: string): string[] {
  const text = stripComments(source)
  const out: string[] = []
  const declarations = /^[ \t]*(?:import|export)\s+(type\s+)?([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/gm
  for (const match of text.matchAll(declarations)) {
    if (match[1]) continue
    const clause = match[2]!.trim()
    const brace = clause.indexOf('{')
    let runtime: boolean
    if (brace === -1) {
      runtime = true
    } else {
      const before = clause.slice(0, brace).replace(/,\s*$/, '').trim()
      if (before) {
        runtime = true
      } else {
        const inner = clause.slice(brace + 1, clause.lastIndexOf('}'))
        const parts = inner.split(',').map((part) => part.trim()).filter(Boolean)
        runtime = parts.length === 0 || parts.some((part) => !/^type\s/.test(part))
      }
    }
    if (runtime) out.push(match[3]!)
  }
  for (const match of text.matchAll(/^[ \t]*import\s+['"]([^'"]+)['"]/gm)) out.push(match[1]!)
  for (const match of text.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) out.push(match[1]!)
  return out
}

function findCycle(graph: Map<string, string[]>): string[] | undefined {
  const state = new Map<string, 1 | 2>()
  const stack: string[] = []
  const visit = (node: string): string[] | undefined => {
    state.set(node, 1)
    stack.push(node)
    for (const next of graph.get(node) ?? []) {
      if (state.get(next) === 1) {
        const start = stack.indexOf(next)
        return [...stack.slice(start), next]
      }
      if (!state.has(next)) {
        const found = visit(next)
        if (found) return found
      }
    }
    stack.pop()
    state.set(node, 2)
    return undefined
  }
  for (const node of graph.keys()) {
    if (state.has(node)) continue
    const found = visit(node)
    if (found) return found
  }
  return undefined
}


describe('the domain import graph', () => {
  // Vite reads the sources as text, so the guard needs no Node filesystem inside the pure domain.
  const files = Object.fromEntries(
    Object.entries(import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>).filter(
      ([path]) => !path.endsWith('.test.ts'),
    ),
  )

  function resolveRelative(from: string, specifier: string): string | undefined {
    if (!specifier.startsWith('.')) return undefined
    const parts = from.split('/').slice(0, -1)
    for (const segment of specifier.split('/')) {
      if (!segment || segment === '.') continue
      if (segment === '..') parts.pop()
      else parts.push(segment)
    }
    const base = parts.join('/')
    for (const candidate of [base, `${base}.ts`, `${base}/index.ts`]) {
      if (candidate in files) return candidate
    }
    return undefined
  }

  it('ignores type-only imports and keeps mixed imports', () => {
    expect(runtimeSpecifiers("import type { A } from './a'\nimport { type B, type C } from './b'")).toEqual([])
    expect(runtimeSpecifiers("import { type A, fn } from './c'\nexport { type B } from './d'")).toEqual(['./c'])
  })

  it('has no runtime import cycle in src/domain', () => {
    const graph = new Map<string, string[]>()
    for (const [path, source] of Object.entries(files)) {
      const edges = runtimeSpecifiers(source)
        .map((specifier) => resolveRelative(path, specifier))
        .filter((target): target is string => Boolean(target))
      graph.set(path, edges)
    }
    const cycle = findCycle(graph)
    expect(cycle).toBeUndefined()
  })
})


describe('quick filters', () => {
  it('toggles each facet without discarding the other active filters', () => {
    const start = with_({ typeIds: ['t-bug'], priorities: ['high'], blocked: true, assigneeIds: ['u-other'] })
    const mine = toggleQuickFilter(start, 'mine', 'u-me')
    expect(mine).toMatchObject({ typeIds: ['t-bug'], priorities: ['high'], blocked: true, assigneeIds: ['u-other', 'u-me'] })
    expect(quickFilterActive(mine, 'mine', 'u-me')).toBe(true)
    // Removing My items leaves the other person, the type and the other filters alone.
    expect(toggleQuickFilter(mine, 'mine', 'u-me')).toMatchObject({
      typeIds: ['t-bug'],
      priorities: ['high'],
      blocked: true,
      assigneeIds: ['u-other'],
    })

    const urgent = toggleQuickFilter(start, 'urgent', 'u-me')
    expect(urgent.priorities).toEqual(['high', 'urgent'])
    expect(quickFilterActive(urgent, 'urgent')).toBe(true)
    expect(toggleQuickFilter(urgent, 'urgent').priorities).toEqual(['high'])

    expect(toggleQuickFilter(start, 'dueSoon').dueSoon).toBe(true)
    expect(quickFilterActive(with_({ dueSoon: true }), 'dueSoon')).toBe(true)
    expect(toggleQuickFilter(start, 'unassigned').unassigned).toBe(true)
    expect(quickFilterActive(with_({ unassigned: true }), 'unassigned')).toBe(true)
    expect(toggleQuickFilter(with_({ blocked: true }), 'blocked').blocked).toBe(false)
  })

  it('keeps My items inactive and unchanged without a current person', () => {
    const filters = with_({ blocked: true })
    expect(quickFilterActive(filters, 'mine', undefined)).toBe(false)
    expect(toggleQuickFilter(filters, 'mine', undefined)).toBe(filters)
  })
})

describe('saved view snapshots', () => {
  const view: ViewConfiguration = {
    detail: 'summary',
    sort: 'priority',
    grouping: 'type',
    density: 'compact',
    filterDisplay: 'hide',
  }

  it('round-trips a whole board view through a URL-safe token', () => {
    const filters = with_({ text: '  gateway ', blocked: true, priorities: ['high'], tagIds: ['tag-1'] })
    const snapshot: ViewSnapshot = snapshotOfView(filters, view)
    const token = encodeViewSnapshot(snapshot)
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(decodeViewSnapshot(token)).toEqual({
      filters: { ...filters, text: 'gateway' },
      ...view,
    })
  })

  it('ignores malformed, truncated or unknown tokens instead of guessing', () => {
    expect(decodeViewSnapshot(undefined)).toBeUndefined()
    expect(decodeViewSnapshot('')).toBeUndefined()
    expect(decodeViewSnapshot('not-valid-base64!!')).toBeUndefined()
    const token = encodeViewSnapshot(snapshotOfView(NO_FILTERS, view))
    expect(decodeViewSnapshot(token.slice(0, 6))).toBeUndefined()
    // Any field outside the vocabulary refuses the whole token; it does not partly apply.
    expect(decodeViewSnapshot(encodeViewSnapshot({ ...snapshotOfView(NO_FILTERS, view), detail: 'huge' as never }))).toBeUndefined()
    expect(decodeViewSnapshot(encodeViewSnapshot({ ...snapshotOfView(NO_FILTERS, view), sort: 'random' as never }))).toBeUndefined()
    expect(decodeViewSnapshot(encodeViewSnapshot({ ...snapshotOfView(NO_FILTERS, view), grouping: 'tag' as never }))).toBeUndefined()
    expect(decodeViewSnapshot(encodeViewSnapshot({ ...snapshotOfView(NO_FILTERS, view), density: 'spacious' as never }))).toBeUndefined()
    expect(decodeViewSnapshot(encodeViewSnapshot({ ...snapshotOfView(NO_FILTERS, view), filterDisplay: 'fade' as never }))).toBeUndefined()
    expect(
      decodeViewSnapshot(encodeViewSnapshot({ ...snapshotOfView(NO_FILTERS, view), filters: { ...NO_FILTERS, blocked: 'yes' as never } })),
    ).toBeUndefined()
  })

  it('matches a saved view only when its carried layout matches too', () => {
    const saved: SavedFilter = {
      id: 'v1',
      name: 'Compact bugs',
      boardId: 'b-atlas',
      filters: with_({ blocked: true }),
      ...view,
    }
    expect(sameSavedView(saved, with_({ blocked: true }), view)).toBe(true)
    expect(sameSavedView(saved, with_({ blocked: true }), { ...view, sort: 'title' })).toBe(false)
    expect(sameSavedView(saved, with_({ overdue: true }), view)).toBe(false)
    // A legacy filter-only saved entry matches under any layout and leaves it alone on apply.
    const legacy: SavedFilter = { id: 'v0', name: 'Legacy', filters: with_({ blocked: true }) }
    expect(sameSavedView(legacy, with_({ blocked: true }), { ...view, detail: 'mini' })).toBe(true)
  })

  it('fills a legacy saved view snapshot from the reader’s fallback layout', () => {
    const legacy: SavedFilter = { id: 'v0', name: 'Legacy', filters: with_({ blocked: true }) }
    expect(snapshotOfSavedView(legacy, view)).toEqual({
      filters: { ...legacy.filters },
      ...view,
    })
    const carried: SavedFilter = { ...legacy, detail: 'mini', sort: 'due', grouping: 'priority', density: 'comfortable', filterDisplay: 'dim' }
    expect(snapshotOfSavedView(carried, view)).toMatchObject({
      detail: 'mini',
      sort: 'due',
      grouping: 'priority',
      density: 'comfortable',
      filterDisplay: 'dim',
    })
  })
})
