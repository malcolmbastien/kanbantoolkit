import { describe, expect, it } from 'vitest'
import {
  archiveOutcome,
  attributedObjectives,
  objectiveRollup,
  okrCoverage,
  blockedBelow,
  canDepend,
  checklistItems,
  checklistProgress,
  dependentSummary,
  decompositionChildren,
  decompositionParent,
  depth,
  dependencyState,
  dependencyTone,
  isArchived,
  isComplete,
  isBlocked,
  inDiscovery,
  initiativeOf,
  lineageOf,
  openDescendants,
  openDependenciesOf,
  rollupOf,
  statusOf,
  statusStageOf,
  withChecklistEntry,
  withChecklistEntryAssignee,
  withChecklistEntryDue,
  withChecklistEntryText,
  withToggledChecklistEntry,
  withoutChecklistEntry,
  uncommittedBelow,
  waitsOn,
  type Graph,
} from './derive'
import { effectiveStage, inheritedWipState, isLeaf, laneCardCount, leafLanes, rootLane, strongestWip, topLevelLanes, wipState } from './lanes'
import { createFixture } from './fixture'
import type { BoardFlow, Edge, FlowState, Item, Lane, Placement, Stage } from './types'

const graphOf = (s: FlowState): Graph => ({ items: s.items, edges: s.edges, links: s.links, placements: s.placements, lanes: s.lanes })
/** A board's flow of one kind, by id — what a lane walk is given now that a kind is not an id. */
const flow = (s: FlowState, boardId: string, kind: 'cards' | 'initiatives' = 'cards'): string =>
  s.flows.find((f) => f.boardId === boardId && f.kind === kind)!.id
const laneByName = (s: FlowState, boardId: string, name: string) =>
  s.lanes.find((l) => l.boardId === boardId && l.name === name)!

describe('generic hierarchy — parent / child', () => {
  const s = createFixture()
  const g = graphOf(s)

  it('counts the issues below, and the percentage is the finished share of them', () => {
    const item = (id: string, extra: Partial<Item> = {}): Item => ({ id, title: id, typeId: 't-story', createdAt: 0, ...extra })
    const edge = (from: string, to: string): Edge => ({ id: `${from}-${to}`, kind: 'decomposition', from, to })
    const lane = (id: string, stage: 'done' | 'inProgress' | 'backlog'): Lane => ({
      id,
      boardId: 'b',
      parentId: 'root',
      order: 0,
      name: id,
      stage,
      flowId: 'f-cards',
    })
    const at = (itemId: string, laneId: string) => ({ id: `p-${itemId}`, boardId: 'b', itemId, laneId })
    /** One delivered leaf and two under way — every leaf one share, whatever the work in it is. */
    const g = (backlog = false): Graph => ({
      items: [item('init', { typeId: 't-initiative' }), item('a', { resolvedAt: 1 }), item('b'), item('c')],
      edges: [edge('init', 'a'), edge('init', 'b'), edge('init', 'c')],
      links: [],
      placements: [at('a', 'done'), at('b', 'ip'), at('c', backlog ? 'backlog' : 'ip')],
      lanes: [lane('done', 'done'), lane('ip', 'inProgress'), lane('backlog', 'backlog')],
    })

    // One issue done of three below it: a third of the bar, and the counts say the same thing.
    const third = rollupOf('init', g())
    expect(third.percent).toBe(33)
    expect([third.done, third.total]).toEqual([1, 3])

    // A Backlog leaf counts in the denominator: unplanned work is work, so it drags the number
    // back rather than flattering it.
    const withBacklog = rollupOf('init', g(true))
    expect(withBacklog.percent).toBe(33)
    expect(withBacklog.uncommitted).toBe(1)

    // Two leaves, one delivered: a half — and with both done, all of it, which is the one case a
    // bucket reads as done.
    const two = (both: boolean): Graph => ({
      items: [item('init', { typeId: 't-initiative' }), item('a', { resolvedAt: 1 }), item('b', both ? { resolvedAt: 1 } : {})],
      edges: [edge('init', 'a'), edge('init', 'b')],
      links: [],
      placements: [at('a', 'done'), at('b', both ? 'done' : 'ip')],
      lanes: [lane('done', 'done'), lane('ip', 'inProgress'), lane('backlog', 'backlog')],
    })
    expect(rollupOf('init', two(false)).percent).toBe(50)
    expect(rollupOf('init', two(true)).percent).toBe(100)
    expect(rollupOf('init', two(true)).bucket).toBe('done')

    // The value is a whole number in the range 0 to 100, in every shape.
    for (const p of [rollupOf('init', g()).percent, rollupOf('init', two(false)).percent, rollupOf('init', g(true)).percent]) {
      expect(Number.isInteger(p)).toBe(true)
      expect(p).toBeGreaterThanOrEqual(0)
      expect(p).toBeLessThanOrEqual(100)
    }

    // The bucket reads the leaves' stages, and nothing else.
    expect(rollupOf('init', two(false)).bucket).toBe('inProgress')
  })

  it('leaves discarded work out of progress, so the bar cannot count it', () => {
    const item = (id: string, extra: Partial<Item> = {}): Item => ({ id, title: id, typeId: 't-story', createdAt: 0, ...extra })
    const edge = (from: string, to: string): Edge => ({ id: `${from}-${to}`, kind: 'decomposition', from, to })
    const lane = (id: string, stage: 'done' | 'inProgress' | 'backlog'): Lane => ({
      id,
      boardId: 'b',
      parentId: 'root',
      order: 0,
      name: id,
      stage,
      flowId: 'f-cards',
    })
    const at = (itemId: string, laneId: string): Placement => ({ id: `p-${itemId}`, boardId: 'b', itemId, laneId })
    const graph: Graph = {
      items: [
        item('init', { typeId: 't-initiative' }),
        item('done', { resolvedAt: 1 }),
        item('working'),
        item('thrown-away', { archived: true, discarded: true, resolvedAt: 2 }),
      ],
      edges: [edge('init', 'done'), edge('init', 'working'), edge('init', 'thrown-away')],
      links: [],
      placements: [at('done', 'done'), at('working', 'ip'), at('thrown-away', 'done')],
      lanes: [lane('done', 'done'), lane('ip', 'inProgress'), lane('backlog', 'backlog')],
    }
    const roll = rollupOf('init', graph)
    expect(roll.total).toBe(2)
    expect(roll.done).toBe(1)
    expect(roll.percent).toBe(50)
    expect(roll.inProgress).toBe(1)
    expect(roll.uncommitted).toBe(0)
  })

  it('depth is derived from the parent chain', () => {
    expect(depth('init-activation', g)).toBe(0)
    expect(depth('init-growth', g)).toBe(1)
    expect(depth('init-onboarding', g)).toBe(2)
    expect(depth('init-signup', g)).toBe(3)
    expect(depth('st-signup-form', g)).toBe(4)
  })

  it('a card has at most one parent', () => {
    expect(decompositionParent('st-signup-form', s.edges)).toBe('init-signup')
    expect(decompositionChildren('init-signup', s.edges)).toContain('st-signup-form')
  })
})

describe('recursive LeanKit lanes', () => {
  const s = createFixture()

  it('every board root is a column split with the standard delivery columns', () => {
    expect(rootLane(s.lanes, flow(s, 'b-atlas'))?.orientation).toBe('columns')
    expect(rootLane(s.lanes, flow(s, 'b-portfolio'))?.orientation).toBe('columns')
    expect(topLevelLanes(s.lanes, flow(s, 'b-atlas')).length).toBe(3)
    expect(topLevelLanes(s.lanes, flow(s, 'b-portfolio')).length).toBe(3)
  })

  it('In Progress is refined into Dev / Test on team boards', () => {
    const inProgress = laneByName(s, 'b-atlas', 'In Progress')
    expect(isLeaf(s.lanes, inProgress.id)).toBe(false)
    const leaves = leafLanes(s.lanes, flow(s, 'b-atlas')).map((l) => l.name)
    expect(leaves).toContain('Dev')
    expect(leaves).toContain('Test')
  })

  it('wip counts walk the subtree', () => {
    const committed = laneByName(s, 'b-atlas', 'Committed')
    expect(laneCardCount(s.lanes, s.placements, committed.id)).toBeGreaterThan(0)
  })
})

describe('dependency state is computed from cells', () => {
  const s = createFixture()
  const g = graphOf(s)

  it('unresolved dependency + not-started dependent = Open / planning risk', () => {
    expect(statusOf('init-gateway', g).resolved).toBe(false)
    expect(statusOf('st-email', g).started).toBe(false)
    expect(dependencyState('init-gateway', 'st-email', g)).toBe('OpenPlanningRisk')
  })

  it('unresolved dependency + in-progress dependent = Open / live blockage', () => {
    expect(dependencyState('init-gateway', 'st-sso', g)).toBe('OpenLiveBlockage')
  })

  it('flips to Satisfied once the dependency moves to a done lane — dependents untouched', () => {
    const s2 = createFixture()
    const done = laneByName(s2, 'b-nova', 'Done')
    s2.placements = s2.placements.map((p) =>
      p.itemId === 'init-gateway' && p.boardId === 'b-nova' ? { ...p, laneId: done.id } : p,
    )
    expect(dependencyState('init-gateway', 'st-email', graphOf(s2))).toBe('Satisfied')
  })

  it('the dependency carries a cross-team dependents count', () => {
    expect(dependentSummary('init-gateway', g).count).toBe(2)
  })

  it('shows one open dependency on the dependent', () => {
    expect(openDependenciesOf('st-email', g).length).toBe(1)
  })
})

describe('a dependency never runs along the decomposition', () => {
  const s = createFixture()
  const g = graphOf(s)

  it('refuses a card waiting on its parent, and a parent waiting on its card', () => {
    // `st-email` rolls up to `init-signup`; either direction would make the rollup a loop.
    expect(canDepend('st-email', 'init-signup', g)).toBe(false)
    expect(canDepend('init-signup', 'st-email', g)).toBe(false)
    // The same holds at any depth, not only for the immediate parent.
    expect(canDepend('st-email', 'init-onboarding', g)).toBe(false)
    expect(canDepend('init-onboarding', 'st-email', g)).toBe(false)
  })

  it('refuses the item itself and an item the graph does not hold', () => {
    expect(canDepend('st-email', 'st-email', g)).toBe(false)
    expect(canDepend('st-email', 'not-on-this-graph', g)).toBe(false)
    expect(canDepend('not-on-this-graph', 'st-email', g)).toBe(false)
  })

  it('accepts two cards side by side in the same subtree', () => {
    expect(canDepend('st-email', 'st-sso', g)).toBe(true)
    expect(canDepend('st-email', 'st-signup-form', g)).toBe(true)
  })

  it('refuses a link to or from a discovery option', () => {
    // st-ratelimit sits in Nova's Ideas cell; st-signup-form is delivery work on Atlas.
    expect(inDiscovery('st-ratelimit', g)).toBe(true)
    expect(inDiscovery('st-signup-form', g)).toBe(false)
    expect(canDepend('st-signup-form', 'st-ratelimit', g)).toBe(false)
    expect(canDepend('st-ratelimit', 'st-signup-form', g)).toBe(false)
  })

  it('refuses a link to or from an item that has been filed away', () => {
    const filed = { ...g.items.find((i) => i.id === 'st-sso')!, archived: true }
    const archivedGraph = { ...g, items: g.items.map((i) => (i.id === 'st-sso' ? filed : i)) }
    expect(canDepend('st-email', 'st-sso', archivedGraph)).toBe(false)
    expect(canDepend('st-sso', 'st-email', archivedGraph)).toBe(false)
  })

  it('refuses a link that would close a loop through an existing one', () => {
    // The fixture already has `st-email` waiting on `init-gateway`. The other direction would
    // make each one wait for the other.
    expect(canDepend('init-gateway', 'st-email', g)).toBe(false)
    // …and an existing link is not a new one.
    expect(canDepend('st-email', 'init-gateway', g)).toBe(false)
  })

  it('refuses a loop that mixes a link with the decomposition', () => {
    // `init-gateway` is not an ancestor of `st-email`, so the hierarchy alone cannot see this:
    // `st-email` waits on `init-gateway`, and `init-gateway` is done only when
    // `st-gateway-contract` is. Adding the third edge would close the loop.
    expect(canDepend('st-gateway-contract', 'st-email', g)).toBe(false)
  })
})

describe('blocked is an explicit status, not derived from links', () => {
  const s = createFixture()
  const g = graphOf(s)

  it('reads the status set on the item', () => {
    expect(isBlocked('st-sso', g)).toBe(true)
    expect(isBlocked('st-email', g)).toBe(false)
  })

  it('blocking an item does not change its cell or dependency state', () => {
    const s2 = createFixture()
    const before = statusOf('st-email', graphOf(s2))
    s2.items = s2.items.map((i) => (i.id === 'st-email' ? { ...i, blocked: true } : i))
    const after = statusOf('st-email', graphOf(s2))
    expect({ ...after }).toEqual({ ...before })
    // A link into an unblocked item stays open — the status is orthogonal.
    expect(dependencyState('init-gateway', 'st-email', graphOf(s2))).toBe('OpenPlanningRisk')
  })

  it('a blockage on a leaf rolls up to its initiative and its top-level parent', () => {
    expect(blockedBelow('st-sso', g)).toBe(0) // a leaf has nothing below it
    expect(blockedBelow('init-signup', g)).toBe(1)
    expect(blockedBelow('init-onboarding', g)).toBe(1)
    // Gateway's cards are discovery options now, and discovery never raises a delivery warning.
    expect(blockedBelow('init-gateway', g)).toBe(0)
  })
})

describe('archive — filed away, still in the data', () => {
  const s = createFixture()
  const g = graphOf(s)

  it('reads the archived flag', () => {
    expect(isArchived(s.items.find((i) => i.id === 'init-legacy'))).toBe(true)
    expect(isArchived(s.items.find((i) => i.id === 'init-signup'))).toBe(false)
    expect(isArchived(undefined)).toBe(false)
  })

  it('archived leaves still count toward rollup but not toward open pressure', () => {
    expect(rollupOf('init-legacy', g).bucket).toBe('done')
    expect(openDescendants('init-legacy', g).length).toBe(0)
    expect(blockedBelow('init-legacy', g)).toBe(0)
  })

  it('says whether the work was finished, and only ever says that', () => {
    // Filed before the distinction existed, so the column it left is the answer: Done reads as
    // completed work, and the fixture's filed chapters all left from Done.
    expect(archiveOutcome(s.items.find((i) => i.id === 'init-legacy')!, g)).toBe('completed')
    // Kept once it is known, whatever the board says afterwards.
    expect(archiveOutcome({ ...s.items.find((i) => i.id === 'init-legacy')!, discarded: true }, g)).toBe('cancelled')
    expect(archiveOutcome({ ...s.items.find((i) => i.id === 'init-legacy')!, discarded: false }, g)).toBe('completed')
  })
})

describe('composition pressure and attribution', () => {
  const s = createFixture()
  const g = graphOf(s)

  it('a team initiative shows its open descendants', () => {
    // 5 children, one (Design signup screens) is in Done.
    expect(decompositionChildren('init-signup', s.edges).length).toBe(5)
    expect(openDescendants('init-signup', g).length).toBe(4)
  })

  it('attributedObjectives reads the attribution edges it is given', () => {
    const edges = [...s.edges, { id: 'x1', kind: 'attribution' as const, from: 'obj-efficiency', to: 'init-activation' }]
    const objs = attributedObjectives('init-activation', edges, s.objectives)
    expect(objs.map((o) => o.id).sort()).toEqual(['obj-activation', 'obj-efficiency'])
  })

  it('okrCoverage reports unmapped initiatives and unserved OKRs', () => {
    const population = ['init-activation', 'init-efficiency', 'init-explore'].map(
      (id) => s.items.find((i) => i.id === id)!,
    )
    const { unmapped, unserved } = okrCoverage(population, s.objectives, s.edges)
    expect(unmapped.map((i) => i.id)).toEqual(['init-explore'])
    expect(unserved.map((o) => o.id)).toEqual(['obj-reliability'])
  })

  it('initiativeOf walks up to the nearest initiative; cards have no OKRs', () => {
    const initiativeTypeId = s.issueTypes.find((t) => t.name === 'Initiative')?.id
    expect(initiativeOf('st-signup-form', g, initiativeTypeId)?.id).toBe('init-signup')
    expect(initiativeOf('init-signup', g, initiativeTypeId)?.id).toBe('init-signup')
    // OKR attribution is initiative-only.
    expect(attributedObjectives('st-signup-form', s.edges, s.objectives)).toEqual([])
  })
})

describe('an objective is as far along as the work that serves it', () => {
  const s = createFixture()
  const g = graphOf(s)

  // A small graph, so the arithmetic is plain: objectives, the initiatives attributed to them,
  // and the leaves below those initiatives.
  const item = (id: string, extra: Partial<Item> = {}): Item => ({ id, title: id, typeId: 't-story', createdAt: 0, ...extra })
  const lane = (id: string, stage: Stage): Lane => ({ id, boardId: 'b', parentId: 'root', order: 0, name: id, stage, flowId: 'f-cards' })
  const at = (itemId: string, laneId: string): Placement => ({ id: `p-${itemId}`, boardId: 'b', itemId, laneId })
  const decomp = (from: string, to: string): Edge => ({ id: `${from}-${to}`, kind: 'decomposition', from, to })
  const attr = (from: string, to: string): Edge => ({ id: `a-${from}-${to}`, kind: 'attribution', from, to })
  const initiative = (id: string): Item => item(id, { typeId: 't-initiative' })

  it('is the rollup of the leaves below the initiatives attributed to it', () => {
    const graph: Graph = {
      items: [item('obj'), initiative('one'), item('a', { resolvedAt: 1 }), item('b')],
      edges: [decomp('one', 'a'), decomp('one', 'b'), attr('obj', 'one')],
      links: [],
      placements: [at('a', 'done'), at('b', 'ip')],
      lanes: [lane('done', 'done'), lane('ip', 'inProgress')],
    }
    // The same shape and the same answer an initiative reports, because it is the same function.
    expect(objectiveRollup('obj', graph)).toEqual(rollupOf('one', graph))
    expect(objectiveRollup('obj', graph)!.percent).toBe(50) // one of the two leaves below it
  })

  it('aggregates several initiatives instead of averaging them', () => {
    const graph: Graph = {
      items: [item('obj'), initiative('one'), initiative('two'), item('a', { resolvedAt: 1 }), item('b')],
      edges: [decomp('one', 'a'), decomp('two', 'b'), attr('obj', 'one'), attr('obj', 'two')],
      links: [],
      placements: [at('a', 'done'), at('b', 'backlog')],
      lanes: [lane('done', 'done'), lane('backlog', 'backlog')],
    }
    // One delivered leaf against one still in Backlog: one of two, not the average of 100% and 0%.
    expect(objectiveRollup('obj', graph)!.percent).toBe(50)
    expect(objectiveRollup('obj', graph)!.done).toBe(1)
    expect(objectiveRollup('obj', graph)!.total).toBe(2)
  })

  it('counts a leaf once, however many attributed initiatives sit above it', () => {
    // A parent initiative and its child are both attributed to the same objective, so the child's
    // leaves are below both of them. Counting them twice would move the number for a reason
    // nobody could see.
    const graph: Graph = {
      items: [item('obj'), initiative('one'), initiative('two'), item('a', { resolvedAt: 1 }), item('b')],
      edges: [decomp('one', 'two'), decomp('two', 'a'), decomp('two', 'b'), attr('obj', 'one'), attr('obj', 'two')],
      links: [],
      placements: [at('a', 'done'), at('b', 'ip')],
      lanes: [lane('done', 'done'), lane('ip', 'inProgress')],
    }
    expect(objectiveRollup('obj', graph)!.total).toBe(2)
    expect(objectiveRollup('obj', graph)!.percent).toBe(50)
  })

  it('has nothing to say about an objective that no initiative serves', () => {
    // Not 0%: an objective with no work has no completeness, and the coverage gap says so.
    const graph: Graph = { items: [item('obj')], edges: [], links: [], placements: [], lanes: [] }
    expect(objectiveRollup('obj', graph)).toBeUndefined()
  })

  it('agrees with okrCoverage about which objectives are served', () => {
    expect(objectiveRollup('obj-activation', g)).toBeDefined()
    expect(objectiveRollup('obj-reliability', g)).toBeUndefined()
    const population = ['init-activation', 'init-efficiency', 'init-explore'].map((id) => s.items.find((i) => i.id === id)!)
    const { unserved } = okrCoverage(population, s.objectives, s.edges)
    for (const o of unserved) expect(objectiveRollup(o.id, g)).toBeUndefined()
  })
})

describe('rollup — a parent status is determined by delivery work', () => {
  const s = createFixture()
  const g = graphOf(s)

  it('reads a reference status from a card column or an initiative rollup, none when unplaced', () => {
    // A leaf card reads its placed column, an initiative the derived bucket of the work below.
    expect(statusStageOf('st-email', g)).toBe('committed')
    expect(statusStageOf('init-signup', g)).toBe(rollupOf('init-signup', g).bucket)
    expect(statusStageOf('init-platform', g)).toBe('committed')
    // An unplaced or unknown item has no guessed status.
    expect(statusStageOf('missing', g)).toBeUndefined()
    const unplaced = { ...g, placements: g.placements.filter((p) => p.itemId !== 'st-email') }
    expect(statusStageOf('st-email', unplaced)).toBeUndefined()
  })

  it('all committed, some started → inProgress; no delivery leaves → committed', () => {
    expect(rollupOf('init-signup', g).bucket).toBe('inProgress')
    expect(rollupOf('init-signup', g).percent).toBe(20)
    expect(rollupOf('init-onboarding', g).bucket).toBe('inProgress')
    // Gateway's cards are still discovery options today: they contribute no delivery leaves.
    expect(rollupOf('init-gateway', g).total).toBe(0)
    expect(rollupOf('init-gateway', g).bucket).toBe('committed')
    expect(rollupOf('init-platform', g).bucket).toBe('committed')
  })

  it('a delivery child stream under way keeps the parent in progress', () => {
    expect(rollupOf('init-onboarding', g).bucket).toBe('inProgress')
    expect(rollupOf('init-platform', g).bucket).toBe('committed')
    expect(rollupOf('init-growth', g).bucket).toBe('inProgress')
  })

  it('moving an option back to discovery drops it from delivery rollup', () => {
    const s2 = createFixture()
    const ideas = laneByName(s2, 'b-atlas', 'Ideas')
    s2.placements = s2.placements.map((p) =>
      p.itemId === 'st-email' && p.boardId === 'b-atlas' ? { ...p, laneId: ideas.id } : p,
    )
    // st-email is now a discovery option; its delivery siblings still count.
    const roll = rollupOf('init-signup', graphOf(s2))
    expect(roll.total).toBe(4)
    expect(roll.bucket).toBe('inProgress')
    expect(rollupOf('init-onboarding', graphOf(s2)).bucket).toBe('inProgress')
  })

  it('moving discovery options into Committed includes them in delivery rollup', () => {
    const s2 = createFixture()
    const ideas = laneByName(s2, 'b-nova', 'Ideas')
    const committed = laneByName(s2, 'b-nova', 'Committed')
    const inProgress = laneByName(s2, 'b-nova', 'Dev')
    expect(rollupOf('init-gateway', graphOf(s2)).total).toBe(0)
    expect(rollupOf('init-gateway', graphOf(s2)).bucket).toBe('committed')

    s2.placements = s2.placements.map((p) =>
      p.boardId === 'b-nova' && p.laneId === ideas.id ? { ...p, laneId: committed.id } : p,
    )
    expect(rollupOf('init-gateway', graphOf(s2)).total).toBe(3)
    expect(rollupOf('init-gateway', graphOf(s2)).bucket).toBe('committed')
    expect(rollupOf('init-platform', graphOf(s2)).bucket).toBe('committed')

    s2.placements = s2.placements.map((p) =>
      p.itemId === 'st-gateway-contract' && p.boardId === 'b-nova' ? { ...p, laneId: inProgress.id } : p,
    )
    expect(rollupOf('init-gateway', graphOf(s2)).bucket).toBe('inProgress')
    expect(rollupOf('init-platform', graphOf(s2)).bucket).toBe('inProgress')
  })

  it('discovery options below a committed initiative are not counted or flagged', () => {
    expect(rollupOf('init-growth', g).bucket).toBe('inProgress')
    expect(uncommittedBelow('init-growth', g)).toBe(0)
    expect(rollupOf('init-platform', g).bucket).toBe('committed')
    expect(uncommittedBelow('init-platform', g)).toBe(0)
    expect(rollupOf('init-signup', g).bucket).toBe('inProgress')
    expect(uncommittedBelow('init-signup', g)).toBe(0)
  })

  it('a committed initiative over a discovery option stays committed', () => {
    const s2 = createFixture()
    const committed = laneByName(s2, 'b-atlas', 'Committed')
    const ideas = laneByName(s2, 'b-atlas', 'Ideas')
    s2.placements = s2.placements.map((p) => {
      if (p.boardId !== 'b-atlas') return p
      return { ...p, laneId: p.itemId === 'st-email' ? ideas.id : committed.id }
    })
    expect(rollupOf('init-signup', graphOf(s2)).bucket).toBe('committed')
    expect(uncommittedBelow('init-signup', graphOf(s2))).toBe(0)
  })

  it('all delivery leaves done → the parent rolls up to done', () => {
    const s2 = createFixture()
    const done = laneByName(s2, 'b-atlas', 'Done')
    const children = ['st-signup-design', 'st-signup-form', 'st-email', 'st-sso', 'df-signup']
    s2.placements = s2.placements.map((p) =>
      p.boardId === 'b-atlas' && children.includes(p.itemId) ? { ...p, laneId: done.id } : p,
    )
    const roll = rollupOf('init-signup', graphOf(s2))
    expect(roll.bucket).toBe('done')
    expect(roll.percent).toBe(100)
  })

  it('a discovery option left below the initiative does not hold its percentage back', () => {
    const s2 = createFixture()
    const done = laneByName(s2, 'b-atlas', 'Done')
    const ideas = laneByName(s2, 'b-atlas', 'Ideas')
    const finished = ['st-signup-design', 'st-signup-form', 'st-email', 'st-sso']
    s2.placements = s2.placements.map((p) => {
      if (p.boardId !== 'b-atlas') return p
      if (finished.includes(p.itemId)) return { ...p, laneId: done.id }
      if (p.itemId === 'df-signup') return { ...p, laneId: ideas.id }
      return p
    })
    const roll = rollupOf('init-signup', graphOf(s2))
    expect(roll.total).toBe(4) // df-signup is discovery, not a delivery leaf
    expect(roll.percent).toBe(100)
    expect(roll.bucket).toBe('done')
  })
})

describe('WIP limit state', () => {
  it('is null below the limit, "at" at the limit, "over" past it', () => {
    expect(wipState(0, undefined)).toBeNull()
    expect(wipState(1, 2)).toBeNull()
    expect(wipState(2, 2)).toBe('at')
    expect(wipState(3, 2)).toBe('over')
  })

  it('a descendant inherits the state of the column above it — the children exist inside it', () => {
    // In Progress (3/3) → Dev (1/2), Test (no limit): both children are inside a full column.
    const inProgress: Lane = { id: 'l-ip', boardId: 'b', parentId: null, order: 0, name: 'In Progress', flowId: 'f-cards', stage: 'inProgress', wipLimit: 3 }
    const dev: Lane = { id: 'l-dev', boardId: 'b', parentId: 'l-ip', order: 0, name: 'Dev', flowId: 'f-cards' }
    const test: Lane = { id: 'l-test', boardId: 'b', parentId: 'l-ip', order: 1, name: 'Test', flowId: 'f-cards' }
    const lanes: Lane[] = [inProgress, dev, test]
    const counts = (id: string) => (id === 'l-ip' ? 3 : id === 'l-dev' ? 1 : 2)
    expect(inheritedWipState(lanes, 'l-dev', counts)).toBe('at')
    expect(inheritedWipState(lanes, 'l-test', counts)).toBe('at')
    expect(inheritedWipState(lanes, 'l-ip', counts)).toBeNull() // the column itself reads its own limit

    // One card more: the column is over, and everything under it says so.
    expect(inheritedWipState(lanes, 'l-dev', (id) => (id === 'l-ip' ? 4 : counts(id)))).toBe('over')
  })

  it('the strongest state wins down the chain — over outranks at, and deeper at-limit ancestors count', () => {
    const grand: Lane = { id: 'g', boardId: 'b', parentId: null, order: 0, name: 'G', flowId: 'f-cards', stage: 'inProgress', wipLimit: 2 }
    const mid: Lane = { id: 'm', boardId: 'b', parentId: 'g', order: 0, name: 'M', flowId: 'f-cards', wipLimit: 1 }
    const leaf: Lane = { id: 'x', boardId: 'b', parentId: 'm', order: 0, name: 'X', flowId: 'f-cards' }
    const lanes: Lane[] = [grand, mid, leaf]
    // Grand is at (2/2) and mid is over (2/1): the leaf reads over, not merely at.
    expect(inheritedWipState(lanes, 'x', (id) => (id === 'g' ? 2 : id === 'm' ? 2 : 0))).toBe('over')
    // Grand over and mid under its own limit: still over.
    expect(inheritedWipState(lanes, 'x', (id) => (id === 'g' ? 3 : id === 'm' ? 1 : 0))).toBe('over')
    // An unbounded chain is nothing.
    expect(inheritedWipState([{ ...grand, wipLimit: undefined }, { ...mid, wipLimit: undefined }, leaf], 'x', () => 9)).toBeNull()
  })

  it('two states at once compose — at inside over is over', () => {
    expect(strongestWip('at', 'over')).toBe('over')
    expect(strongestWip('over', null)).toBe('over')
    expect(strongestWip('at', null)).toBe('at')
    expect(strongestWip(null, null)).toBeNull()
  })
})

describe('typed stage columns (Committed / In Progress / Done)', () => {
  const s = createFixture()

  it('every seeded board has three delivery columns and Team/Program boards own a discovery flow', () => {
    expect(s.boards.length).toBeGreaterThan(0)
    for (const board of s.boards) {
      const tops = topLevelLanes(s.lanes, flow(s, board.id))
      expect(tops.map((t) => t.name)).toEqual(['Committed', 'In Progress', 'Done'])
      expect(tops.map((t) => t.stage)).toEqual(['committed', 'inProgress', 'done'])
      const discovery = s.flows.find((f) => f.boardId === board.id && f.kind === 'discovery')
      if (board.band === 'portfolio') {
        expect(discovery).toBeUndefined()
      } else {
        expect(discovery).toBeDefined()
        expect(topLevelLanes(s.lanes, discovery!.id).map((t) => t.stage)).toEqual(['ideas', 'explore', 'readyToCommit'])
      }
    }
  })

  it('split sub-columns inherit their column type', () => {
    const dev = laneByName(s, 'b-atlas', 'Dev')
    const test = laneByName(s, 'b-atlas', 'Test')
    expect(effectiveStage(s.lanes, dev.id)).toBe('inProgress')
    expect(effectiveStage(s.lanes, test.id)).toBe('inProgress')
  })

  it('leaf status reads from the stage (a Done-column leaf resolves)', () => {
    expect(statusOf('st-signup-design', graphOf(s)).resolved).toBe(true)
  })
})

describe('boundary waiting — local cards waiting on an external item', () => {
  const s = createFixture()

  it('is true for a local card with a still-open dependency on the external item', () => {
    const g = graphOf(s)
    // st-email and st-sso both depend on init-gateway (a Team Nova initiative).
    expect(waitsOn('st-email', 'init-gateway', g)).toBe(true)
    expect(waitsOn('st-sso', 'init-gateway', g)).toBe(true)
    // Not the other direction, and not for an unrelated item.
    expect(waitsOn('init-gateway', 'st-email', g)).toBe(false)
    expect(waitsOn('st-email', 'init-onboarding', g)).toBe(false)
  })
})

describe('lineage — the chain a card rolls up through', () => {
  const s = createFixture()
  const g = graphOf(s)

  it('walks from the root down to the item', () => {
    expect(lineageOf('st-email', g).map((i) => i.id)).toEqual([
      'init-activation',
      'init-growth',
      'init-onboarding',
      'init-signup',
      'st-email',
    ])
  })

  it('an item with no parent is its own lineage', () => {
    expect(lineageOf('init-activation', g).map((i) => i.id)).toEqual(['init-activation'])
  })
})

describe('checklist — sub-tasks inside a card', () => {
  const card = (checklist?: Item['checklist']): Item => ({ id: 'x', title: 'X', typeId: 't-story', createdAt: 0, checklist })

  it('reports progress and tolerates a missing checklist', () => {
    expect(checklistProgress(undefined)).toEqual({ done: 0, total: 0 })
    expect(checklistItems(card())).toEqual([])
    const c = card([
      { id: 'a', text: 'One', done: true },
      { id: 'b', text: 'Two', done: false },
      { id: 'c', text: 'Three', done: true },
    ])
    expect(checklistProgress(c)).toEqual({ done: 2, total: 3 })
  })

  it('adds, ticks and removes an entry without touching the others', () => {
    const start = card([{ id: 'a', text: 'One', done: true }])
    const added = withChecklistEntry(start, { id: 'b', text: 'Two', done: false })
    expect(added.checklist).toEqual([
      { id: 'a', text: 'One', done: true },
      { id: 'b', text: 'Two', done: false },
    ])

    // Ticking is a toggle that stamps the time, and it leaves the entries it was not asked
    // about alone. Unticking takes the stamp away again.
    const ticked = withToggledChecklistEntry(added, 'b', 1234)
    expect(ticked.checklist?.[1]).toEqual({ id: 'b', text: 'Two', done: true, doneAt: 1234 })
    expect(ticked.checklist?.[0]).toEqual({ id: 'a', text: 'One', done: true })
    expect(withToggledChecklistEntry(ticked, 'b', 5678).checklist?.[1]).toEqual({ id: 'b', text: 'Two', done: false })

    expect(withoutChecklistEntry(ticked, 'a').checklist).toEqual([{ id: 'b', text: 'Two', done: true, doneAt: 1234 }])

    // Every edit tolerates a card that has no checklist yet, and an entry that is not there.
    expect(withChecklistEntry(card(), { id: 'x', text: 'X', done: false }).checklist).toHaveLength(1)
    expect(withoutChecklistEntry(card(), 'nope').checklist).toEqual([])
    expect(withToggledChecklistEntry(card(), 'nope', 1234).checklist).toEqual([])

    // ...and none of them mutates what it was given.
    expect(start.checklist).toEqual([{ id: 'a', text: 'One', done: true }])
  })

  it('renames an entry, and clearing its text removes it', () => {
    const c = card([
      { id: 'a', text: 'One', done: false },
      { id: 'b', text: 'Two', done: true },
    ])
    expect(withChecklistEntryText(c, 'a', '  Renamed  ').checklist).toEqual([
      { id: 'a', text: 'Renamed', done: false },
      { id: 'b', text: 'Two', done: true },
    ])
    // Renaming keeps the tick: the words changed, not the state.
    expect(withChecklistEntryText(c, 'b', 'Still two').checklist?.[1]).toEqual({ id: 'b', text: 'Still two', done: true })

    // Clearing the line is how you delete it — the same gesture as the remove button.
    expect(withChecklistEntryText(c, 'a', '   ').checklist).toEqual([{ id: 'b', text: 'Two', done: true }])
    // An entry that is not there is left alone, and the original is untouched.
    expect(withChecklistEntryText(c, 'nope', 'X').checklist).toEqual(c.checklist)
    expect(c.checklist?.[0].text).toBe('One')
  })

  it('gives an entry a person and a day, and takes them away again', () => {
    const c = card([{ id: 'a', text: 'One', done: false }])
    const assigned = withChecklistEntryAssignee(c, 'a', 'u-ada')
    expect(assigned.checklist).toEqual([{ id: 'a', text: 'One', done: false, assigneeId: 'u-ada' }])
    expect(withChecklistEntryAssignee(assigned, 'a', undefined).checklist).toEqual([{ id: 'a', text: 'One', done: false }])

    const due = withChecklistEntryDue(c, 'a', '2026-12-20')
    expect(due.checklist).toEqual([{ id: 'a', text: 'One', done: false, dueDate: '2026-12-20' }])
    expect(withChecklistEntryDue(due, 'a', undefined).checklist).toEqual([{ id: 'a', text: 'One', done: false }])
    expect(c.checklist).toEqual([{ id: 'a', text: 'One', done: false }])
  })
})

describe('a rollup is a count', () => {
  const lane = (id: string, stage: Stage): Lane => ({ id, boardId: 'b', parentId: null, order: 0, name: id, flowId: 'f-cards', stage })
  const place = (itemId: string, laneId: string): Placement => ({ id: `p-${itemId}`, boardId: 'b', itemId, laneId, rank: 0 })
  const item = (id: string, extra: Partial<Item> = {}): Item => ({ id, title: id, typeId: 't-card', createdAt: 0, ...extra })
  const edge = (from: string, to: string): Edge => ({ id: `e-${to}`, kind: 'decomposition', from, to })

  const withChildren = (count: number): Graph => ({
    items: [item('init'), ...Array.from({ length: count }, (_, i) => item(`c${i}`))],
    lanes: [lane('todo', 'backlog')],
    placements: [place('init', 'todo'), ...Array.from({ length: count }, (_, i) => place(`c${i}`, 'todo'))],
    links: [],
    edges: Array.from({ length: count }, (_, i) => edge('init', `c${i}`)),
  })

  it('counts the work below — one issue, one share — and has nothing to weigh', () => {
    // A childless item is its own leaf, the way `leafItems` answers for it: one issue, itself. The
    // face hides the percentage when nothing is below, so that 1 is never read as "1 of 1 done"
    // about work that does not exist.
    const alone = rollupOf('init', withChildren(0))
    expect([alone.done, alone.total]).toEqual([0, 1])
    expect(rollupOf('init', withChildren(3)).total).toBe(3)
    // The field is gone from the model, so it cannot creep back through a rollup.
    expect('size' in rollupOf('init', withChildren(2))).toBe(false)
  })
})

/**
 * The derived layer reads a *placement's lane*, never the flow that lane belongs to. These cases
 * exist to keep it that way: two cards flows are two trees, and nothing a person computes about
 * the work — completion, rollup, unplanned work, load — may depend on which tree a card sits in.
 */
describe('the derived rules do not learn about flows', () => {
  const DELIVERY: BoardFlow = { id: 'f-a', boardId: 'b', kind: 'cards', name: 'Delivery', order: 0 }
  const SUPPORT: BoardFlow = { id: 'f-b', boardId: 'b', kind: 'cards', name: 'Support', order: 1 }
  const rootOf = (f: BoardFlow): Lane => ({
    id: `r-${f.id}`,
    boardId: 'b',
    parentId: null,
    order: 0,
    name: '',
    flowId: f.id,
    orientation: 'columns',
  })
  const cell = (f: BoardFlow, stage: Stage): Lane => ({
    id: `${f.id}-${stage}`,
    boardId: 'b',
    parentId: `r-${f.id}`,
    order: 0,
    name: stage,
    flowId: f.id,
    stage,
  })
  const lanes = [
    rootOf(DELIVERY),
    cell(DELIVERY, 'backlog'),
    cell(DELIVERY, 'inProgress'),
    cell(DELIVERY, 'done'),
    rootOf(SUPPORT),
    cell(SUPPORT, 'backlog'),
    cell(SUPPORT, 'done'),
  ]
  const item = (id: string, extra: Partial<Item> = {}): Item => ({ id, title: id, typeId: 't-story', createdAt: 0, ...extra })
  const at = (itemId: string, laneId: string): Placement => ({ id: `p-${itemId}`, boardId: 'b', itemId, laneId })
  const edge = (from: string, to: string): Edge => ({ id: `${from}-${to}`, kind: 'decomposition', from, to })
  const graph = (items: Item[], placements: Placement[], edges: Edge[] = []): Graph => ({ items, edges, links: [], placements, lanes })

  it('completion is the column, whichever tree the column is in', () => {
    expect(isComplete('a', graph([item('a')], [at('a', 'f-b-done')]))).toBe(true)
    expect(isComplete('b', graph([item('b')], [at('b', 'f-a-done')]))).toBe(true)
    // Same column name, different column: only the one in Done is finished.
    expect(isComplete('c', graph([item('c')], [at('c', 'f-b-backlog')]))).toBe(false)
  })

  it('a rollup is the same number whether its leaves sit in one flow or two', () => {
    const parent = item('p', { typeId: 't-initiative' })
    const edges = [edge('p', 'a'), edge('p', 'b')]
    const oneFlow = graph([parent, item('a'), item('b')], [at('a', 'f-a-done'), at('b', 'f-a-backlog')], edges)
    const twoFlows = graph([parent, item('a'), item('b')], [at('a', 'f-a-done'), at('b', 'f-b-backlog')], edges)

    expect(rollupOf('p', twoFlows)).toEqual(rollupOf('p', oneFlow))
    expect(rollupOf('p', twoFlows)).toMatchObject({ total: 2, done: 1, uncommitted: 1, percent: 50 })
  })

  it('unplanned work below a commitment counts the same in another flow', () => {
    const parent = item('p', { typeId: 't-initiative' })
    const edges = [edge('p', 'a'), edge('p', 'b')]
    // One leaf committed and started, one still unplanned — committed but not fully planned.
    const twoFlows = graph(
      [parent, item('a'), item('b')],
      [at('a', 'f-a-inProgress'), at('b', 'f-b-backlog')],
      edges,
    )
    expect(rollupOf('p', twoFlows).bucket).toBe('inProgress')
    expect(uncommittedBelow('p', twoFlows)).toBe(1)
  })

  it('the same limit in two flows counts two populations, not one', () => {
    // A limit is a lane's own: two lanes called the same thing in two trees do not pool their cards.
    const lanesWithLimits = lanes.map((l) =>
      l.id === 'f-a-inProgress' || l.id === 'f-b-backlog' ? { ...l, wipLimit: 1 } : l,
    )
    const placements = [at('a', 'f-a-inProgress'), at('b', 'f-b-backlog')]

    expect(laneCardCount(lanesWithLimits, placements, 'f-a-inProgress')).toBe(1)
    expect(laneCardCount(lanesWithLimits, placements, 'f-b-backlog')).toBe(1)
    // Both are at their own limit — neither is over it because the other has a card.
    expect(wipState(laneCardCount(lanesWithLimits, placements, 'f-a-inProgress'), 1)).toBe('at')
    expect(wipState(laneCardCount(lanesWithLimits, placements, 'f-b-backlog'), 1)).toBe('at')
    expect(inheritedWipState(lanesWithLimits, 'f-b-backlog', () => 0)).toBe(null)
  })
})

describe('how a card reads its open dependencies', () => {
  const item = (id: string, extra: Partial<Item> = {}): Item => ({
    id,
    title: id,
    typeId: 't-card',
    createdAt: 0,
    ...extra,
  })
  const now = Date.UTC(2026, 10, 22)

  it('is calm for an ordinary wait, and when there are no open dependencies', () => {
    expect(dependencyTone([], now)).toBe('calm')
    expect(dependencyTone([item('gateway', { dueDate: '2027-03-01' })], now)).toBe('calm')
  })

  it('needs attention when the blocker is blocked or overdue', () => {
    expect(dependencyTone([item('gateway', { blocked: true })], now)).toBe('attention')
    expect(dependencyTone([item('gateway', { dueDate: '2020-01-01' })], now)).toBe('attention')
    // One quiet wait does not mask the other that needs attention.
    expect(dependencyTone([item('quiet'), item('late', { dueDate: '2020-01-01' })], now)).toBe('attention')
  })
})
