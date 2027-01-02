import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { archiveOutcome, decompositionChildren, decompositionParent, checklistProgress, dependencyState, descendants, openDependenciesOf, rollupOf, statusOf } from './domain/derive'
import { boardCardTypeId, boardInitiativeCategories, boardInitiatives, cardTypes, defaultDropLane, defaultCardTypeId, descendantBoards, initiativeCellOf, initiativeCategoryById, initiativeRanks, initiativesCarryingCategory, itemsCarryingTag, NONE_TYPE_ID, searchItems, tagsOf } from './domain/board'
import { cardsFlows } from './domain/flows'
import { ancestorsOf, childrenOf, effectiveLaneKind, effectiveStage, isLeaf, laneCardCount, leafLanes, placementsInOrder, rootLane, topLevelLanes } from './domain/lanes'
import type { Board, FlowKind, Item, Lane, Placement, Stage } from './domain/types'
import { activeFilterCount, ageDays, hasActiveFilters, matchesFilters, NO_FILTERS, type SavedFilter, type ViewSnapshot } from './domain/filters'
import { EMPTY_TIMELINE_FILTERS } from './domain/timelineFilter'
import { cumulativeFlow, flowRecord, flowSummary, throughput, weeklyBuckets } from './domain/metrics'
import { SEED_TODAY } from './domain/seed'
import { STRESS_BOARD_ID, STRESS_PREFIX } from './domain/stressBoard'
import { initiativeHealth } from './domain/health'
import { draftChanged, flushQueue, isBoardSurface, migratePersisted, migrateState, persistedEqual, persistedSlice, useStore, PERSIST_VERSION } from './store'
import { poll, stopLive } from './lib/live'
import { queue } from './lib/queue'
import { useAuth } from './lib/auth'
import { useSync } from './lib/sync'
import { usePresence } from './lib/presence'
// The seam's guard reads the source it is guarding. `?raw` keeps the test in the browser project
// rather than reaching for node's filesystem, which the app's own config does not allow.
import storeSource from './store.ts?raw'
import storeSyncSource from './store/sync.ts?raw'
import storeWorkspaceSource from './store/workspace.ts?raw'
import { viewOf, type ViewName } from './lib/url'
import { BUILT_IN_TEMPLATES } from './domain/seed'
import { createFixture } from './domain/fixture'

vi.stubGlobal('localStorage', {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
})

const s = () => useStore.getState()

/**
 * Back to a known world: the store's own default view, with the *fixture's* work in it. The demo
 * dataset (`seed.ts`) is for people to look at and will change as the story does; the assertions
 * below name specific cards, so they run against the fixture, which is the same boards with a
 * world built to be asserted about.
 */
const resetToFixture = () => {
  s().resetDemo()
  useStore.setState({ ...createFixture() })
}
const graph = () => {
  const st = s()
  return { items: st.items, edges: st.edges, links: st.links, placements: st.placements, lanes: st.lanes }
}
const flow = (boardId: string, kind: FlowKind = 'cards'): string =>
  s().flows.find((f) => f.boardId === boardId && f.kind === kind)!.id
const kindOfLane = (lane: Lane): FlowKind | undefined =>
  s().flows.find((f) => f.id === lane.flowId)?.kind
const laneByName = (boardId: string, name: string, kind: FlowKind = 'cards') => {
  if (name === 'Backlog') {
    const discovery = s().flows.find((f) => f.boardId === boardId && f.kind === 'discovery')
    const ideas = discovery ? s().lanes.find((l) => l.flowId === discovery.id && l.name === 'Ideas') : undefined
    if (ideas) return ideas
    name = 'Committed'
  } else if (name === 'Not Started') {
    name = 'Committed'
  }
  const lane = s().lanes.find((l) => l.boardId === boardId && l.name === name && kindOfLane(l) === kind)
  if (lane) return lane
  return s().lanes.find((l) => l.boardId === boardId && l.name === name)!
}

describe('store actions', () => {
  beforeEach(() => resetToFixture())

  it('keeps history a read answered with, without taking a revision', () => {
    const before = s().items.find((item) => item.id === 'st-email')!
    const entry = { id: 'l-read', at: Date.now(), kind: 'noted' as const, note: 'Read from the server' }
    s().recordHistory('st-email', [entry])

    const after = s().items.find((item) => item.id === 'st-email')!
    expect(after.log?.filter((e) => e.id === 'l-read')).toEqual([entry])
    expect(after.rev).toBe(before.rev)

    // Asking for the same page again adds nothing, and an unknown card is not invented.
    const log = after.log
    s().recordHistory('st-email', [entry])
    expect(s().items.find((item) => item.id === 'st-email')!.log).toBe(log)
    s().recordHistory('nope', [entry])
    expect(s().items.some((item) => item.id === 'nope')).toBe(false)
  })

  it('one parent: setParent replaces any existing parent', () => {
    s().setParent('st-signup-form', 'init-welcome')
    expect(decompositionParent('st-signup-form', s().edges)).toBe('init-welcome')
    s().setParent('st-signup-form', 'init-signup')
    expect(decompositionParent('st-signup-form', s().edges)).toBe('init-signup')
  })

  it('makes a child card with its parent already set, and opens it for naming', () => {
    const board = s().boards.find((b) => b.id === 'b-atlas')!
    const lane = defaultDropLane(board, s().flows, s().lanes, 'b-atlas')!
    const before = s().items.length

    s().addCard({ boardId: 'b-atlas', typeId: 't-story', laneId: lane.id, title: 'New card', parentId: 'init-signup' })

    expect(s().items).toHaveLength(before + 1)
    const child = s().items.find((item) => item.title === 'New card')!
    // The lineage is part of the creation, not a second act after it.
    expect(decompositionParent(child.id, s().edges)).toBe('init-signup')
    expect(child.log?.map((entry) => entry.kind)).toEqual(['created', 'edited'])
    expect(child.log?.at(-1)?.note).toBe('Rolls up to New signup flow')
    // The card is in front, with its placeholder title ready to be typed over.
    expect(s().selectedItemId).toBe(child.id)
    expect(s().titleFocusItemId).toBe(child.id)
  })

  it('does not make a child under something that is not an initiative', () => {
    const board = s().boards.find((b) => b.id === 'b-atlas')!
    const lane = defaultDropLane(board, s().flows, s().lanes, 'b-atlas')!
    const before = s().items.length

    // A card cannot be a parent; the domain refuses, and a refusal creates nothing at all.
    s().addCard({ boardId: 'b-atlas', typeId: 't-story', laneId: lane.id, title: 'Orphan', parentId: 'st-email' })
    expect(s().items).toHaveLength(before)
    expect(s().items.some((item) => item.title === 'Orphan')).toBe(false)
  })

  it('makes a board from the Upstream Kanban template, with one end-to-end flow', () => {
    const id = s().addBoard('Upstream board', 'team', false, 'tpl-upstream-kanban')
    const flows = s().flows.filter((flow) => flow.boardId === id && flow.kind === 'cards')
    expect(flows.map((flow) => flow.name)).toEqual(['End to end'])

    const lanes = s().lanes.filter((lane) => lane.boardId === id)
    const names = lanes.map((lane) => lane.name)
    for (const name of ['Ready', 'Ready to Pull', 'Next', 'Being Pulled', 'Analysis', 'Development', 'Test', 'UAT', 'Pulled', 'Ready to Deploy']) {
      expect(names, name).toContain(name)
    }
    // The old Backlog root left delivery with the discovery flow.
    expect(names).not.toContain('Idea')
    // One tree: every card lane answers to the board's one cards flow.
    const cardsFlows = new Set(flows.map((entry) => entry.id))
    for (const lane of lanes.filter((entry) => cardsFlows.has(entry.flowId))) {
      expect(cardsFlows.has(lane.flowId), lane.name).toBe(true)
    }
    // And the initiatives flow is the standard one, not part of the template.
    expect(s().flows.some((flow) => flow.boardId === id && flow.kind === 'initiatives')).toBe(true)
  })

  it('converts a card into an initiative, keeping the item and moving it to its stage section', () => {
    // The fixture opens on the portfolio; the card being converted is on Team Atlas.
    s().selectBoard('b-atlas')
    const before = s().items.find((item) => item.id === 'st-email')!
    const placementBefore = s().placements.find((placement) => placement.itemId === 'st-email' && placement.boardId === s().boardId)!
    const stage = effectiveStage(s().lanes, placementBefore.laneId)!
    const logBefore = before.log?.length ?? 0
    const oldTypeName = s().issueTypes.find((type) => type.id === before.typeId)!.name

    expect(s().promoteToInitiative('st-email')).toBe(true)

    const after = s().items.find((item) => item.id === 'st-email')!
    // The same item, not a copy: everything a person wrote is still there.
    expect(after.id).toBe('st-email')
    expect(after.title).toBe(before.title)
    expect(after.description).toBe(before.description)
    expect(after.assignees).toEqual(before.assignees)
    expect(after.createdAt).toBe(before.createdAt)
    expect(after.rev).toBe((before.rev ?? 0) + 1)
    // It wears the reserved type, carries no kind, and names the type it gave up.
    expect(after.typeId).toBe('t-initiative')
    expect(after.initiativeCategoryId).toBeUndefined()
    expect(after.log?.length).toBe(logBefore + 1)
    expect(after.log?.at(-1)?.note).toBe(`Converted from a card (was ${oldTypeName})`)

    // Its placement left the cards flow for the initiatives section of the same stage.
    const placementAfter = s().placements.find((placement) => placement.itemId === 'st-email' && placement.boardId === s().boardId)!
    expect(placementAfter.id).toBe(placementBefore.id)
    expect(placementAfter.laneId).not.toBe(placementBefore.laneId)
    expect(effectiveStage(s().lanes, placementAfter.laneId)).toBe(stage)
    expect(s().flows.find((flow) => flow.id === s().lanes.find((lane) => lane.id === placementAfter.laneId)!.flowId)!.kind).toBe(
      'initiatives',
    )
  })

  it('refuses to convert what is not a live card, and changes nothing', () => {
    s().selectBoard('b-atlas')
    // An initiative is already one; an archived card is read-only.
    expect(s().promoteToInitiative('init-signup')).toBe(false)
    expect(s().promoteToInitiative('missing')).toBe(false)
    const card = s().items.find((item) => item.id === 'st-email')!
    s().archiveItem('st-email')
    expect(s().promoteToInitiative('st-email')).toBe(false)
    expect(s().items.find((item) => item.id === 'st-email')).toMatchObject({
      typeId: card.typeId,
      rev: (card.rev ?? 0) + 1,
    })
  })

  it('reveals a card by unfolding its workflow and every column above it', () => {
    s().selectBoard('b-atlas')
    const placement = s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')!
    const lane = s().lanes.find((l) => l.id === placement.laneId)!
    const folded = [lane.id, ...ancestorsOf(s().lanes, lane.id).map((l) => l.id)]
    for (const id of folded) if (!s().collapsedLanes[id]) s().toggleCollapse(id)
    s().toggleWorkflow(lane.flowId)
    expect(folded.every((id) => s().collapsedLanes[id])).toBe(true)
    expect(s().collapsedWorkflows[lane.flowId]).toBe(true)

    s().revealItem('st-signup-form')
    // The card is open, and the way to it is unfolded rather than left folded behind it.
    expect(s().selectedItemId).toBe('st-signup-form')
    expect(s().collapsedWorkflows[lane.flowId]).toBe(false)
    for (const id of folded) expect(s().collapsedLanes[id]).toBe(false)
  })

  it('reveals a card on another board by opening that board first', () => {
    s().selectBoard('b-nova')
    s().revealItem('st-email')
    expect(s().boardId).toBe('b-atlas')
    expect(s().selectedItemId).toBe('st-email')
  })

  it('refuses a parent or a dependency that has been filed away', () => {
    // Archiving an initiative takes its subtree with it; the store must not link new work to it.
    s().archiveItem('init-billing')
    s().setParent('st-email', 'init-billing')
    expect(decompositionParent('st-email', s().edges)).toBe('init-signup')

    expect(s().addDependency('st-email', 'st-usage-billing')).toBe(false)
    expect(s().addDependency('st-usage-billing', 'st-email')).toBe(false)
  })

  it('a parent is never the item itself nor one of its descendants — and a refusal changes nothing', () => {
    const parentOf = (id: string) => decompositionParent(id, s().edges)

    // A card rolls up to an initiative, and moving it to another one replaces the first.
    expect(parentOf('st-email')).toBe('init-signup')
    s().setParent('st-email', 'init-welcome')
    expect(parentOf('st-email')).toBe('init-welcome')

    // A parent is an initiative: a card is not one, so it is refused.
    s().setParent('st-email', 'st-signup-form')
    expect(parentOf('st-email')).toBe('init-welcome')

    // Itself — refused *before* the old parent is dropped, because asking for something
    // impossible must not quietly detach the item instead.
    s().setParent('st-email', 'st-email')
    expect(parentOf('st-email')).toBe('init-welcome')

    // A descendant. The fixture runs strategic → line of business → value stream → team, so
    // `init-signup` sits two levels below `init-onboarding` — a cycle the drawer's picker would
    // have excluded and a drop target does not.
    expect(parentOf('init-onboarding')).toBe('init-growth')
    s().setParent('init-onboarding', 'init-signup')
    expect(parentOf('init-onboarding')).toBe('init-growth')
    s().setParent('init-onboarding', 'init-onboarding')
    expect(parentOf('init-onboarding')).toBe('init-growth')
  })

  it('a selection rolls up to one initiative in one operation, and refuses as a whole', () => {
    const parentOf = (id: string) => decompositionParent(id, s().edges)
    const logs = (id: string) => s().items.find((i) => i.id === id)!.log ?? []
    const selection = ['st-email', 'st-sso', 'init-signup']
    const counts = selection.map((id) => logs(id).length)

    // V1, V3: three cards and an initiative, one parent, one write. An initiative can be a child
    // of another — it is the *parent* that must be an initiative, not the child.
    expect(s().setParents(selection, 'init-welcome')).toBe(true)
    selection.forEach((id, i) => {
      expect(parentOf(id)).toBe('init-welcome')
      // V5: each one that changed says so once.
      expect(logs(id)).toHaveLength(counts[i] + 1)
      expect(logs(id).at(-1)!.note).toContain('Welcome experience')
    })

    // V2: the same call again replaces what is there with itself — no change, no entry.
    const again = selection.map((id) => logs(id).length)
    expect(s().setParents(selection, 'init-welcome')).toBe(true)
    selection.forEach((id, i) => expect(logs(id)).toHaveLength(again[i]))

    // V4, R7: half-applying is worse than refusing. `init-onboarding` sits above `init-signup`,
    // so this pair cannot both roll up to it — and the items that could have are left exactly as
    // they were.
    const edges = s().edges.length
    const parents = selection.map(parentOf)
    expect(s().setParents(['st-email', 'st-sso', 'init-onboarding'], 'init-signup')).toBe(false)
    expect(s().edges).toHaveLength(edges)
    selection.forEach((id, i) => expect(parentOf(id)).toBe(parents[i]))

    // The same for a selection that names itself as the parent.
    expect(s().setParents(['init-signup'], 'init-signup')).toBe(false)
    expect(parentOf('init-signup')).toBe('init-welcome')

    // An empty selection is nothing to do, not a success.
    expect(s().setParents([], 'init-welcome')).toBe(false)
  })

  it('a parent change is written to the log, and a call that changes nothing says nothing', () => {
    const logs = (id: string) => s().items.find((i) => i.id === id)!.log ?? []

    s().setParent('st-email', 'init-welcome')
    expect(logs('st-email').at(-1)).toMatchObject({ kind: 'edited' })
    expect(logs('st-email').at(-1)!.note).toContain(s().items.find((i) => i.id === 'init-welcome')!.title)

    // The same call again changes nothing, so it records nothing: the log is decisions, not
    // gestures.
    const before = logs('st-email').length
    s().setParent('st-email', 'init-welcome')
    expect(logs('st-email')).toHaveLength(before)

    // Clearing it says what it left.
    s().setParent('st-email', null)
    expect(logs('st-email').at(-1)!.note).toContain('No longer rolls up to')
  })

  it('splitting a leaf into a container moves its cards into the first sub-lane', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    const before = s().placements.filter((p) => p.laneId === ns.id).length
    s().splitLane(ns.id, 'rows')
    const kids = childrenOf(s().lanes, ns.id)
    expect(kids.length).toBe(2)
    expect(isLeaf(s().lanes, ns.id)).toBe(false)
    expect(s().placements.filter((p) => p.laneId === kids[0].id).length).toBe(before)
  })

  it('an initiative\'s section is derived from its work; its cell is the user\'s arrangement', () => {
    const g = () => graph()
    // Seeded in b-nova's Not Started, but its work has started — the rollup wins, so
    // the placement is stale and the initiative falls back to the section's first cell.
    expect(rollupOf('init-welcome', g()).bucket).toBe('inProgress')
    const ip = topLevelLanes(s().lanes, flow('b-nova', 'initiatives')).find((l) => l.stage === 'inProgress')!
    const seeded = s().placements.find((p) => p.itemId === 'init-welcome' && p.boardId === 'b-nova')!.laneId
    expect(effectiveStage(s().lanes, seeded)).toBe('committed') // stale, and ignored

    const cell = initiativeCellOf('init-welcome', 'b-nova', g(), s().flows)!
    expect(cell.sectionId).toBe(ip.id)
    expect(cell.cellId).toBe(childrenOf(s().lanes, ip.id)[0]?.id ?? ip.id)
  })

  it('an initiative is rearranged within its section, never across one', () => {
    const g = () => graph()
    const section = (stage: Stage) =>
      topLevelLanes(s().lanes, flow('b-nova', 'initiatives')).find((l) => l.stage === stage)!
    const ip = section('inProgress')
    // The initiatives flow starts standard; refining it is the initiatives flow's own
    // business — splitting a section here gives initiatives cells to arrange within.
    s().splitLane(ip.id, 'columns')
    const cells = childrenOf(s().lanes, ip.id)
    expect(cells.length).toBe(2)

    s().moveInitiative('init-welcome', 'b-nova', cells[1].id)
    expect(initiativeCellOf('init-welcome', 'b-nova', g(), s().flows)?.cellId).toBe(cells[1].id)
    expect(initiativeCellOf('init-welcome', 'b-nova', g(), s().flows)?.sectionId).toBe(ip.id)

    // Crossing into another section is refused: the section is derived, not chosen.
    s().moveInitiative('init-welcome', 'b-nova', section('done').id)
    expect(initiativeCellOf('init-welcome', 'b-nova', g(), s().flows)?.cellId).toBe(cells[1].id)
    expect(initiativeCellOf('init-welcome', 'b-nova', g(), s().flows)?.sectionId).toBe(ip.id)
  })

  it('an initiative rolls up with the card below it, instead of vanishing from the flow', () => {
    // An initiative in Committed and a card in Committed, the card made its child — then the
    // card moves to In Progress. The initiative belongs to In Progress by rollup, and the flow
    // places it there rather than leaving it in no cell of any section.
    const boardId = 'b-atlas'
    const section = (stage: Stage) => topLevelLanes(s().lanes, flow(boardId, 'initiatives')).find((l) => l.stage === stage)!
    const ranksOf = (stage: Stage) =>
      [...initiativeRanks(graph(), boardId, section(stage).id, boardInitiatives(graph(), boardId, s().issueTypes), s().flows).values()]
        .flat()
        .map((i) => i.id)
    s().addCard({ boardId, typeId: 't-initiative', laneId: section('committed').id, title: 'Rolling initiative' })
    s().addCard({ boardId, typeId: 't-story', laneId: laneByName(boardId, 'Not Started').id, title: 'Rolling card' })
    const ini = s().items.find((i) => i.title === 'Rolling initiative')!.id
    const card = s().items.find((i) => i.title === 'Rolling card')!.id
    s().setParent(card, ini)
    expect(ranksOf('committed')).toContain(ini)

    s().moveCard(card, boardId, laneByName(boardId, 'Dev').id)

    expect(rollupOf(ini, graph()).bucket).toBe('inProgress')
    expect(ranksOf('inProgress')).toContain(ini)
    expect(ranksOf('committed')).not.toContain(ini)
  })

  it('a nested container can gain a child; the top level is fixed', () => {
    const ip = laneByName('b-atlas', 'In Progress') // a columns container
    const before = childrenOf(s().lanes, ip.id).length
    s().addLane(ip.id)
    expect(childrenOf(s().lanes, ip.id).length).toBe(before + 1)

    const root = rootLane(s().lanes, flow('b-atlas'))!
    const topBefore = childrenOf(s().lanes, root.id).length
    s().addLane(root.id) // top-level columns are fixed
    expect(childrenOf(s().lanes, root.id).length).toBe(topBefore)
    expect(topBefore).toBe(3)
  })

  it('dependency self-cleans when the dependency moves to a done lane', () => {
    const done = laneByName('b-atlas', 'Done')
    expect(statusOf('st-signup-form', graph()).resolved).toBe(false)
    expect(dependencyState('st-signup-form', 'st-tour', graph())).toBe('OpenLiveBlockage')
    s().moveCard('st-signup-form', 'b-atlas', done.id)
    expect(statusOf('st-signup-form', graph()).resolved).toBe(true)
    expect(dependencyState('st-signup-form', 'st-tour', graph())).toBe('Satisfied')
  })

  it('WIP limits are visual only — they never block a move', () => {
    const done = laneByName('b-nova', 'Done')
    s().setLaneWip(done.id, 1)
    s().moveCard('st-welcome-copy', 'b-nova', done.id)
    s().moveCard('st-tour', 'b-nova', done.id) // over the limit, still allowed
    expect(s().placements.find((p) => p.itemId === 'st-tour' && p.boardId === 'b-nova')?.laneId).toBe(done.id)
  })

  it('defaults Committed to queue, marks either kind, inherits on split, and refuses initiatives and discovery lanes', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    const ideas = laneByName('b-atlas', 'Backlog')
    const done = laneByName('b-atlas', 'Done')
    expect(effectiveLaneKind(s().lanes, ns.id)).toBe('queue') // Committed defaults to Queue
    expect(effectiveLaneKind(s().lanes, done.id)).toBe('active')
    // Discovery and initiatives lanes carry no delivery mark, and the write refuses.
    s().setLaneKind(ideas.id, 'queue')
    expect(s().lanes.find((l) => l.id === ideas.id)?.kind).toBeUndefined()
    s().setLaneKind(ns.id, 'active')
    expect(s().lanes.find((l) => l.id === ns.id)?.kind).toBe('active')
    expect(effectiveLaneKind(s().lanes, ns.id)).toBe('active')
    s().setLaneKind(ns.id, 'queue')
    expect(s().lanes.find((l) => l.id === ns.id)?.kind).toBe('queue')
    expect(effectiveLaneKind(s().lanes, ns.id)).toBe('queue')

    // A split inherits the mark; one cell marking itself Active does not unmark its sibling.
    s().splitLane(ns.id, 'columns')
    const kids = childrenOf(s().lanes, ns.id)
    expect(kids.map((k) => effectiveLaneKind(s().lanes, k.id))).toEqual(['queue', 'queue'])
    s().setLaneKind(kids[0].id, 'active')
    expect(effectiveLaneKind(s().lanes, kids[0].id)).toBe('active')
    expect(effectiveLaneKind(s().lanes, kids[1].id)).toBe('queue')
    // Inheritance is the ancestor walk, not a copy made at split time: re-marking the parent
    // re-reads on the unmarked cell, and the marked cell keeps its own answer.
    s().setLaneKind(ns.id, 'active')
    expect(effectiveLaneKind(s().lanes, kids[1].id)).toBe('active')
    expect(effectiveLaneKind(s().lanes, kids[0].id)).toBe('active')
    s().setLaneKind(ns.id, 'queue')
    expect(effectiveLaneKind(s().lanes, kids[1].id)).toBe('queue')

    // Initiatives lanes arrange outcomes; they carry no delivery mark, and the write refuses.
    const section = laneByName('b-nova', 'Not Started', 'initiatives')
    s().setLaneKind(section.id, 'queue')
    expect(s().lanes.find((l) => l.id === section.id)?.kind).toBeUndefined()
  })

  it('custom types can be added, renamed and recoloured', () => {
    const before = s().issueTypes.length
    s().addIssueType('Risk', '#ef4444', 'shield')
    const added = s().issueTypes[s().issueTypes.length - 1]
    expect(s().issueTypes.length).toBe(before + 1)
    expect(added.icon).toBe('shield')
    s().updateIssueType(added.id, { name: 'Threat' })
    expect(s().issueTypes.find((t) => t.id === added.id)?.name).toBe('Threat')
    // Clearing the icon is an update like any other: the field goes, the type stays.
    s().updateIssueType(added.id, { icon: undefined })
    expect(s().issueTypes.find((t) => t.id === added.id)?.icon).toBeUndefined()
  })

  it('None is built in: it cannot be added twice, renamed or removed', () => {
    const before = s().issueTypes.length
    expect(s().addIssueType('None', '#000000')).toBe(NONE_TYPE_ID)
    expect(s().issueTypes.length).toBe(before)
    s().updateIssueType(NONE_TYPE_ID, { name: 'Nothing', color: '#000000' })
    expect(s().issueTypes.find((t) => t.id === NONE_TYPE_ID)).toMatchObject({ name: 'None', color: '#64748b' })
    s().removeIssueType(NONE_TYPE_ID)
    expect(s().issueTypes.some((t) => t.id === NONE_TYPE_ID)).toBe(true)
  })

  it('an aggregating board links specific workflows, and refuses duplicates and cycles', () => {
    const vstream = () => s().boards.find((b) => b.id === 'b-portfolio')!
    const links = () => vstream().linkedWorkflows ?? []
    expect(links()).toContainEqual({ boardId: 'b-atlas', flowId: 'flow-b-atlas-initiatives' })

    s().removeLinkedWorkflow('b-portfolio', 'b-atlas', 'flow-b-atlas-initiatives')
    expect(links()).not.toContainEqual({ boardId: 'b-atlas', flowId: 'flow-b-atlas-initiatives' })
    s().addLinkedWorkflow('b-portfolio', 'b-atlas', 'flow-b-atlas-initiatives')
    expect(links()).toContainEqual({ boardId: 'b-atlas', flowId: 'flow-b-atlas-initiatives' })

    // The same team board can separately link one of its cards flows.
    s().addLinkedWorkflow('b-portfolio', 'b-atlas', 'flow-b-atlas-cards')
    expect(links()).toContainEqual({ boardId: 'b-atlas', flowId: 'flow-b-atlas-cards' })
    expect(links()).toContainEqual({ boardId: 'b-atlas', flowId: 'flow-b-atlas-initiatives' })

    // Linking the same workflow twice is refused.
    const before = links().length
    s().addLinkedWorkflow('b-portfolio', 'b-atlas', 'flow-b-atlas-cards')
    expect(links()).toHaveLength(before)

    // A cycle is refused: the value stream already links the line of business, so it cannot
    // link its own ancestor back. A portfolio also offers no workflow to link.
    s().addLinkedWorkflow('b-portfolio', 'b-lob', 'flow-b-lob-initiatives')
    expect(links().some((link) => link.boardId === 'b-lob')).toBe(false)
    s().addLinkedWorkflow('b-portfolio', 'b-strategy', 'flow-b-strategy-initiatives')
    expect(links().some((link) => link.boardId === 'b-strategy')).toBe(false)
    // Self-links are refused too.
    s().addLinkedWorkflow('b-portfolio', 'b-portfolio', 'flow-b-portfolio-initiatives')
    expect(links().some((link) => link.boardId === 'b-portfolio')).toBe(false)
    // A coordination board offers only its initiatives flow, not its scaffold cards flow.
    s().addLinkedWorkflow('b-portfolio', 'b-lob', 'flow-b-lob-cards')
    expect(links().some((link) => link.flowId === 'flow-b-lob-cards')).toBe(false)

    // Removing a board removes every workflow link to it.
    s().removeLinkedBoard('b-portfolio', 'b-atlas')
    expect(links().some((link) => link.boardId === 'b-atlas')).toBe(false)

    // A portfolio links no workflows at all.
    s().addLinkedWorkflow('b-strategy', 'b-portfolio', 'flow-b-portfolio-initiatives')
    expect(s().boards.find((b) => b.id === 'b-strategy')?.linkedWorkflows).toBeUndefined()
  })

  it('removing a linked flow or board removes links to it', () => {
    // A program links a team workflow; removing that flow clears the link.
    s().selectBoard('b-atlas')
    const cardsFlowId = s().addCardsFlow('Linked proof')!
    s().addLinkedWorkflow('b-portfolio', 'b-atlas', cardsFlowId)
    expect(s().boards.find((b) => b.id === 'b-portfolio')?.linkedWorkflows).toContainEqual({
      boardId: 'b-atlas',
      flowId: cardsFlowId,
    })
    expect(s().removeFlow(cardsFlowId)).toBe(true)
    const afterFlow = s().boards.find((b) => b.id === 'b-portfolio')?.linkedWorkflows ?? []
    expect(afterFlow.some((link) => link.flowId === cardsFlowId)).toBe(false)
    expect(afterFlow).toContainEqual({ boardId: 'b-atlas', flowId: 'flow-b-atlas-initiatives' })

    // Removing a source board takes every link to it.
    s().removeBoard('b-atlas')
    for (const board of s().boards) {
      expect((board.linkedWorkflows ?? []).some((link) => link.boardId === 'b-atlas')).toBe(false)
    }
  })

  it('descendantBoards walks the aggregation graph transitively for programs', () => {
    expect(descendantBoards(s().boards, 'b-lob').map((b) => b.id).sort()).toEqual([
      'b-atlas',
      'b-nova',
      'b-portfolio',
    ])
    // A portfolio links no workflows, so it has no descendant graph to walk.
    expect(descendantBoards(s().boards, 'b-strategy')).toEqual([])
  })

  it('links a team initiative under a management initiative', () => {
    const before = s().items.length
    s().linkTeamInitiative('init-onboarding', 'b-nova', 'Linked initiative')
    expect(s().items.length).toBe(before + 1)
    const created = s().items[s().items.length - 1]
    expect(s().edges.some((e) => e.kind === 'decomposition' && e.from === 'init-onboarding' && e.to === created.id)).toBe(true)
    expect(s().placements.some((p) => p.itemId === created.id && p.boardId === 'b-nova')).toBe(true)
  })

  it('can build a custom layout from the standard typed columns', () => {
    s().addBoard('Sketch')
    const boardId = s().boardId
    const root = rootLane(s().lanes, flow(boardId))!
    const cols = () => childrenOf(s().lanes, root.id)
    expect(cols().map((c) => c.name)).toEqual(['Committed', 'In Progress', 'Done'])
    expect(cols().map((c) => c.stage)).toEqual(['committed', 'inProgress', 'done'])

    s().renameLane(cols()[1].id, 'Doing')
    s().splitLane(cols()[1].id, 'rows', 2)
    const rows = childrenOf(s().lanes, cols()[1].id)
    s().splitLane(rows[0].id, 'columns', 3)
    expect(childrenOf(s().lanes, rows[0].id).length).toBe(3)
    expect(effectiveStage(s().lanes, childrenOf(s().lanes, rows[0].id)[0].id)).toBe('inProgress')
    expect(leafLanes(s().lanes, flow(boardId)).length).toBeGreaterThanOrEqual(6)
  })

  it('renames a typed column without changing its stage or moving anything', () => {
    const root = rootLane(s().lanes, flow('b-atlas'))!
    const columns = () => topLevelLanes(s().lanes, flow('b-atlas'))
    const before = columns().map((c) => ({ id: c.id, stage: c.stage }))
    const status = () => s().items.map((i) => statusOf(i.id, graph()))
    const counts = () =>
      leafLanes(s().lanes, flow('b-atlas')).map((l) => laneCardCount(s().lanes, s().placements, l.id))
    const statusBefore = status()
    const countsBefore = counts()

    // The label is the team's own — 'In flight' is still the in-progress column.
    const ip = laneByName('b-atlas', 'In Progress')
    s().renameLane(ip.id, 'In flight')

    const renamed = laneByName('b-atlas', 'In flight')
    expect(renamed.id).toBe(ip.id)
    expect(renamed.stage).toBe('inProgress')
    expect(childrenOf(s().lanes, root.id).map((c) => ({ id: c.id, stage: c.stage }))).toEqual(before)
    // Nothing moved: status comes from the column's stage, never from its name.
    expect(status()).toEqual(statusBefore)
    expect(counts()).toEqual(countsBefore)
  })

  it('a board keeps the type it was made with', () => {
    expect(s().boards.find((b) => b.id === 'b-strategy')?.band).toBe('portfolio')
    expect(s().boards.find((b) => b.id === 'b-portfolio')?.band).toBe('program')
    expect(s().boards.find((b) => b.id === 'b-atlas')?.band).toBe('team')
    // Refused, not warned: the board that is already there does not change type.
    expect(s().setBoardBand('b-atlas', 'program')).toBe(false)
    expect(s().boards.find((b) => b.id === 'b-atlas')?.band).toBe('team')
    const before = s().boards.length
    s().addBoard('Fresh')
    expect(s().boards.length).toBe(before + 1)
    expect(s().boards[s().boards.length - 1].band).toBe('team')
  })

  it('a new board takes an explicit band, and only opens when asked', () => {
    const before = s().boards.length
    s().addBoard('Value stream', 'program')
    expect(s().boards.length).toBe(before + 1)
    const created = s().boards[s().boards.length - 1]
    expect(created.band).toBe('program')
    expect(created.linkedWorkflows).toEqual([]) // a coordination board can aggregate others
    expect(s().boardId).toBe(created.id) // the TopBar's create opens it…
    expect(s().editMode).toBe(true) // …in edit mode

    // Every board starts as the standard typed columns.
    const root = rootLane(s().lanes, flow(created.id))!
    const cols = childrenOf(s().lanes, root.id)
    expect(cols.map((c) => c.name)).toEqual(['Committed', 'In Progress', 'Done'])
    expect(cols.map((c) => c.stage)).toEqual(['committed', 'inProgress', 'done'])

    // A team board carries no linkedWorkflows.
    s().addBoard('Squad', 'team')
    expect(s().boards[s().boards.length - 1].linkedWorkflows).toBeUndefined()

    // An explicit `open: false` leaves the reader where they are.
    s().cancelEdit()
    const current = s().boardId
    s().addBoard('Another stream', 'program', false)
    expect(s().boards[s().boards.length - 1].band).toBe('program')
    expect(s().boardId).toBe(current)
    expect(s().editMode).toBe(false)
  })

  it('archiving a board retires it without touching anything it holds', () => {
    const lanes = s().lanes.filter((l) => l.boardId === 'b-atlas').length
    const placements = s().placements.filter((p) => p.boardId === 'b-atlas').length

    s().archiveBoard('b-atlas')
    const archived = s().boards.find((b) => b.id === 'b-atlas')!
    expect(archived.archived).toBe(true)
    expect(typeof archived.archivedAt).toBe('number')
    // Nothing is destroyed: lanes, placements and the aggregation edges all survive, so
    // unarchiving restores the graph with nothing to repair.
    expect(s().lanes.filter((l) => l.boardId === 'b-atlas').length).toBe(lanes)
    expect(s().placements.filter((p) => p.boardId === 'b-atlas').length).toBe(placements)
    expect(s().boards.find((b) => b.id === 'b-portfolio')?.linkedWorkflows).toContainEqual({
      boardId: 'b-atlas',
      flowId: 'flow-b-atlas-initiatives',
    })

    s().unarchiveBoard('b-atlas')
    const restored = s().boards.find((b) => b.id === 'b-atlas')!
    expect(restored.archived).toBeUndefined()
    expect(restored.archivedAt).toBeUndefined()
    expect('archived' in restored).toBe(false)
  })

  it('entering the board workspace leaves the board section behind', () => {
    s().selectBoard('b-atlas')
    s().toggleFilters()
    s().openItem('st-email')
    expect(s().showFilters).toBe(false) // opening a card dismissed the panel

    s().toggleBoards()
    expect(s().showBoards).toBe(true)
    // The workspace is organisation-level, so no board panel survives into it.
    expect(s().showFilters).toBe(false)
    expect(s().selectedItemId).toBe(null)

    // Opening a board puts you back in the board section.
    s().selectBoard('b-nova')
    expect(s().showBoards).toBe(false)
    expect(s().boardId).toBe('b-nova')
  })

  it('saves a board as a template and instantiates it without the work', () => {
    const placementsBefore = s().placements.length
    const templatesBefore = s().boardTemplates.length

    s().saveBoardAsTemplate('b-atlas', 'Team flow')
    const template = s().boardTemplates[s().boardTemplates.length - 1]
    expect(s().boardTemplates.length).toBe(templatesBefore + 1)
    expect(template.name).toBe('Team flow')
    // The board carries two cards flows and an initiatives flow, and the initiatives flow is
    // fixed at the top of the template.
    expect(template.flows.map((f) => f.name)).toEqual(['Initiatives', 'Cards', 'Support'])
    expect(template.lanes.map((l) => l.name)).toEqual([
      'Committed',
      'In Progress',
      'Done',
      'Committed',
      'In Progress',
      'Dev',
      'Test',
      'Done',
      'Committed',
      'In Progress',
      'Done',
    ])
    expect(JSON.stringify(template)).not.toMatch(/linkedWorkflows|itemId|placement/)

    s().addBoard('Squad', undefined, false, template.id)
    const created = s().boards[s().boards.length - 1]
    expect(cardsFlows(s().flows, created.id).map((f) => f.name)).toEqual(['Cards', 'Support'])
    const root = rootLane(s().lanes, cardsFlows(s().flows, created.id)[0].id)!
    expect(childrenOf(s().lanes, root.id).map((l) => l.name)).toEqual(['Committed', 'In Progress', 'Done'])
    const ip = childrenOf(s().lanes, root.id).find((l) => l.name === 'In Progress')!
    expect(childrenOf(s().lanes, ip.id).map((l) => l.name)).toEqual(['Dev', 'Test'])
    // Its own lanes, and no work copied across.
    const atlasRoot = rootLane(s().lanes, flow('b-atlas'))!
    expect(childrenOf(s().lanes, root.id)[0].id).not.toBe(childrenOf(s().lanes, atlasRoot.id)[0].id)
    expect(s().placements.length).toBe(placementsBefore)
    // The template is unchanged and still usable.
    expect(template.lanes).toHaveLength(11)

    // A program's template is its initiatives flow: that is the design a program arranges.
    s().saveBoardAsTemplate('b-portfolio', 'Program flow')
    const program = s().boardTemplates[s().boardTemplates.length - 1]
    expect(program.band).toBe('program')
    expect(program.flows.map((f) => f.kind)).toEqual(['initiatives'])
    s().addBoard('Program two', undefined, false, program.id)
    const created2 = s().boards[s().boards.length - 1]
    expect(created2.band).toBe('program')
    expect(created2.linkedWorkflows).toEqual([])
    // A program keeps the model's hidden scaffold cards flow, but its design is the
    // initiatives flow the template carried.
    expect(cardsFlows(s().flows, created2.id).map((f) => f.name)).toEqual(['Cards'])
    expect(topLevelLanes(s().lanes, flow(created2.id, 'initiatives')).map((l) => l.stage)).toEqual([
      'committed',
      'inProgress',
      'done',
    ])

    // A portfolio tracks objectives and the four typed columns rather than holding a design:
    // it cannot be saved as a template.
    const saved = s().boardTemplates.length
    s().saveBoardAsTemplate('b-strategy', 'Portfolio flow')
    expect(s().boardTemplates.length).toBe(saved)

    // A team template is not applied to a portfolio: a portfolio keeps the standard shape.
    s().addBoard('Portfolio with a team template', 'portfolio', false, template.id)
    const portfolio = s().boards[s().boards.length - 1]
    expect(portfolio.band).toBe('portfolio')
    expect(cardsFlows(s().flows, portfolio.id).map((f) => f.name)).toEqual(['Cards'])
    expect(topLevelLanes(s().lanes, flow(portfolio.id, 'initiatives')).map((l) => l.stage)).toEqual([
      'committed',
      'inProgress',
      'done',
    ])

    // An explicit band still wins over the template's — and a template for another board type
    // is not applied to it.
    s().addBoard('Explicit', 'team', false, program.id)
    const explicit = s().boards[s().boards.length - 1]
    expect(explicit.band).toBe('team')
    expect(cardsFlows(s().flows, explicit.id).map((f) => f.name)).toEqual(['Cards'])
  })

  it('a template can be started from scratch, with a board type', () => {
    // A team template starts with a cards flow and the initiatives flow every board has.
    s().newBoardTemplate('Squad flow', 'team')
    const team = s().boardTemplates[s().boardTemplates.length - 1]
    expect(team.name).toBe('Squad flow')
    expect(team.band).toBe('team')
    expect(team.flows.map((f) => f.kind)).toEqual(['initiatives', 'cards'])
    for (const flow of team.flows) {
      const lanes = team.lanes.filter((l) => l.flowKey === flow.key)
      expect(lanes.map((l) => l.name)).toEqual(['Committed', 'In Progress', 'Done'])
      expect(lanes.map((l) => l.stage)).toEqual(['committed', 'inProgress', 'done'])
      expect(lanes.every((l) => l.parentKey === null)).toBe(true)
    }

    // A program makes no cards, so its template is the initiatives flow alone.
    s().newBoardTemplate('Program flow', 'program')
    const program = s().boardTemplates[s().boardTemplates.length - 1]
    expect(program.band).toBe('program')
    expect(program.flows.map((f) => f.kind)).toEqual(['initiatives'])
    expect(program.lanes.map((l) => l.name)).toEqual(['Committed', 'In Progress', 'Done'])

    // A portfolio is a reading of the work, not a design of its own.
    const before = s().boardTemplates.length
    expect(s().newBoardTemplate('Portfolio flow', 'portfolio')).toBeUndefined()
    expect(s().boardTemplates.length).toBe(before)

    // A blank name is refused.
    s().newBoardTemplate('   ', 'team')
    expect(s().boardTemplates.length).toBe(before)

    // Ids are unique, so two templates never collide.
    const count = s().boardTemplates.length
    s().newBoardTemplate('Squad flow', 'team')
    expect(s().boardTemplates).toHaveLength(count + 1)
    expect(new Set(s().boardTemplates.map((x) => x.id)).size).toBe(count + 1)
  })

  it('duplicates a board without duplicating its work', () => {
    const boardsBefore = s().boards.length
    const placementsBefore = s().placements.length

    s().duplicateBoard('b-atlas')
    expect(s().boards.length).toBe(boardsBefore + 1)
    const copy = s().boards[s().boards.length - 1]
    expect(copy.name).toBe('Team Atlas copy')

    // The design came across…
    const root = rootLane(s().lanes, flow(copy.id))!
    expect(childrenOf(s().lanes, root.id).map((l) => l.name)).toEqual(['Committed', 'In Progress', 'Done'])
    const ip = childrenOf(s().lanes, root.id).find((l) => l.name === 'In Progress')!
    expect(childrenOf(s().lanes, ip.id).map((l) => l.name)).toEqual(['Dev', 'Test'])
    // …and the work did not.
    expect(s().placements.length).toBe(placementsBefore)
    expect(s().placements.some((p) => p.boardId === copy.id)).toBe(false)

    // Editing the copy cannot disturb the original.
    s().renameLane(childrenOf(s().lanes, root.id)[0].id, 'Icebox')
    expect(childrenOf(s().lanes, rootLane(s().lanes, flow('b-atlas'))!.id)[0].name).toBe('Committed')

    // A coordination board brings its links with it.
    s().duplicateBoard('b-portfolio')
    const program = s().boards[s().boards.length - 1]
    expect(program.band).toBe('program')
    expect(program.linkedWorkflows).toEqual([
      { boardId: 'b-atlas', flowId: 'flow-b-atlas-initiatives' },
      { boardId: 'b-nova', flowId: 'flow-b-nova-initiatives' },
    ])
  })

  it('keeps the two workflows independent', () => {
    const boardId = 'b-atlas'
    const section = (kind: FlowKind, stage: Stage) =>
      topLevelLanes(s().lanes, flow(boardId, kind)).find((l) => l.stage === stage)!
    const cardsNs = section('cards', 'committed')
    const initNs = section('initiatives', 'committed')

    // Splitting a cards column gives the initiatives flow nothing…
    expect(childrenOf(s().lanes, cardsNs.id)).toEqual([])
    s().splitLane(cardsNs.id, 'columns')
    expect(childrenOf(s().lanes, cardsNs.id).length).toBe(2)
    expect(childrenOf(s().lanes, initNs.id)).toEqual([])

    // …and splitting an initiatives section leaves the cards flow alone.
    s().splitLane(initNs.id, 'columns', 3)
    expect(childrenOf(s().lanes, initNs.id).length).toBe(3)
    expect(childrenOf(s().lanes, cardsNs.id).length).toBe(2)

    // Renaming one side never renames the other.
    s().renameLane(cardsNs.id, 'Ready')
    expect(section('initiatives', 'committed').name).toBe('Committed')

    // And the two trees never share a lane.
    const cardsIds = new Set(s().lanes.filter((l) => kindOfLane(l) === 'cards').map((l) => l.id))
    expect(s().lanes.filter((l) => kindOfLane(l) === 'initiatives').some((l) => cardsIds.has(l.id))).toBe(false)
  })

  it('a team template carries its initiatives flow, cells and all', () => {
    // The design a board is read through is part of the template: a split section is a split.
    const ns = topLevelLanes(s().lanes, flow('b-atlas', 'initiatives')).find((l) => l.stage === 'committed')!
    s().splitLane(ns.id, 'columns')
    s().saveBoardAsTemplate('b-atlas', 'With initiatives cells')
    const template = s().boardTemplates.at(-1)!

    s().addBoard('Team copy', undefined, false, template.id)
    const board = s().boards.at(-1)!
    // The cards design comes across…
    expect(topLevelLanes(s().lanes, flow(board.id)).map((l) => l.name)).toEqual([
      'Committed',
      'In Progress',
      'Done',
    ])
    // …and so does the initiatives design, cell for cell.
    const madeNs = topLevelLanes(s().lanes, flow(board.id, 'initiatives')).find((l) => l.stage === 'committed')!
    expect(childrenOf(s().lanes, madeNs.id).map((l) => l.name)).toEqual(['Column 1', 'Column 2'])
  })

  it('a program template brings its initiatives cells and no template cards', () => {
    // A program arranges its initiatives sections by hand; that arrangement is its design.
    const ns = topLevelLanes(s().lanes, flow('b-portfolio', 'initiatives')).find((l) => l.stage === 'committed')!
    s().splitLane(ns.id, 'columns')
    s().saveBoardAsTemplate('b-portfolio', 'Program design')
    const template = s().boardTemplates.at(-1)!
    expect(template.band).toBe('program')
    expect(template.flows.map((f) => f.kind)).toEqual(['initiatives'])

    const before = s().boards.length
    s().addBoard('Program board', undefined, false, template.id)
    const board = s().boards[before]
    expect(board.band).toBe('program')
    // The initiatives flow, cell for cell…
    const init = topLevelLanes(s().lanes, flow(board.id, 'initiatives'))
    expect(init.map((l) => l.name)).toEqual(['Committed', 'In Progress', 'Done'])
    const madeNs = init.find((l) => l.stage === 'committed')!
    expect(childrenOf(s().lanes, madeNs.id).map((l) => l.name)).toEqual(['Column 1', 'Column 2'])
    // …and the model's hidden scaffold cards flow, not a template's.
    expect(cardsFlows(s().flows, board.id).map((f) => f.name)).toEqual(['Cards'])
  })

  it('templates are managed and round-trip through persistence', () => {
    const before = s().boardTemplates.length
    s().saveBoardAsTemplate('b-atlas', 'Team flow')
    expect(persistedSlice(s()).boardTemplates).toHaveLength(before + 1)

    const id = s().boardTemplates[s().boardTemplates.length - 1].id
    s().renameBoardTemplate(id, 'Renamed flow')
    expect(s().boardTemplates.find((t) => t.id === id)?.name).toBe('Renamed flow')

    s().removeBoardTemplate(id)
    expect(s().boardTemplates.some((t) => t.id === id)).toBe(false)
    expect(s().boardTemplates).toHaveLength(before)

    // Older state simply has no collection; the migration supplies the built-ins.
    const migrated = migrateState({ boards: [] }) as { boardTemplates: { id: string }[] }
    expect(migrated.boardTemplates.map((t) => t.id)).toEqual(['tpl-feature-flow', 'tpl-scrum', 'tpl-upstream-kanban', 'tpl-basic-kanban', 'tpl-personal-kanban', 'tpl-scrumban', 'tpl-shape-up', 'tpl-incident-response', 'tpl-design-sprint', 'tpl-marketing', 'tpl-sales-pipeline', 'tpl-hiring', 'tpl-onboarding'])
  })

  it('the migration adds built-in templates without duplicating them', () => {
    // State from before templates existed gets them.
    const fresh = migrateState({ boards: [] }) as { boardTemplates: { id: string }[] }
    expect(fresh.boardTemplates.map((t) => t.id)).toContain('tpl-scrum')

    // State that already has them is left alone — no second copy on every rehydrate.
    const again = migrateState({ boards: [], boardTemplates: fresh.boardTemplates }) as {
      boardTemplates: { id: string }[]
    }
    expect(again.boardTemplates.filter((t) => t.id === 'tpl-scrum')).toHaveLength(1)

    // A user's own template survives alongside the built-in.
    const withOwn = migrateState({
      boards: [],
      boardTemplates: [{ id: 'mine', name: 'Mine', band: 'team', lanes: [] }],
    }) as { boardTemplates: { id: string }[] }
    expect(withOwn.boardTemplates.map((t) => t.id).sort()).toEqual([
      'mine',
      'tpl-basic-kanban',
      'tpl-design-sprint',
      'tpl-feature-flow',
      'tpl-hiring',
      'tpl-incident-response',
      'tpl-marketing',
      'tpl-onboarding',
      'tpl-personal-kanban',
      'tpl-sales-pipeline',
      'tpl-scrum',
      'tpl-scrumban',
      'tpl-shape-up',
      'tpl-upstream-kanban',
    ])

    // A built-in whose definition has changed since it was stored is brought up to date.
    const stale = migrateState({
      boards: [],
      boardTemplates: [{ ...BUILT_IN_TEMPLATES[0], lanes: [] }],
    }) as { boardTemplates: { id: string; lanes: unknown[] }[] }
    expect(stale.boardTemplates.find((t) => t.id === 'tpl-scrum')?.lanes.length).toBeGreaterThan(0)
  })

  it('the migration gives an older template the initiatives flow it never had', () => {
    const migrated = migrateState({
      boards: [],
      boardTemplates: [
        {
          id: 'mine',
          name: 'Mine',
          band: 'team',
          flows: [{ key: 'f0', kind: 'cards', name: 'Cards', order: 0 }],
          lanes: [{ key: 'k0', flowKey: 'f0', parentKey: null, order: 0, name: 'Backlog', stage: 'backlog' }],
        },
      ],
    }) as {
      boardTemplates: { id: string; flows: { key: string; kind: string }[]; lanes: { flowKey: string }[] }[]
    }
    const mine = migrated.boardTemplates.find((t) => t.id === 'mine')!
    expect(mine.flows.map((f) => f.kind)).toEqual(['initiatives', 'cards'])
    // Every lane still names a flow that exists.
    const keys = new Set(mine.flows.map((f) => f.key))
    expect(mine.lanes.every((l) => keys.has(l.flowKey))).toBe(true)

    // Running the migration again adds no second copy.
    const again = migrateState({ boards: [], boardTemplates: migrated.boardTemplates }) as typeof migrated
    const againMine = again.boardTemplates.find((t) => t.id === 'mine')!
    expect(againMine.flows.filter((f) => f.kind === 'initiatives')).toHaveLength(1)
  })

  it('the migration fixes the initiatives flow at the top of a stored template', () => {
    const migrated = migrateState({
      boards: [],
      boardTemplates: [
        {
          id: 'mine',
          name: 'Mine',
          band: 'team',
          flows: [
            { key: 'f0', kind: 'cards', name: 'Cards', order: 0 },
            { key: 'i0', kind: 'initiatives', name: 'Initiatives', order: 1 },
          ],
          lanes: [{ key: 'k0', flowKey: 'f0', parentKey: null, order: 0, name: 'Backlog', stage: 'backlog' }],
        },
      ],
    }) as { boardTemplates: { id: string; flows: { kind: string; order: number }[] }[] }
    const mine = migrated.boardTemplates.find((t) => t.id === 'mine')!
    expect(mine.flows.map((flow) => flow.kind)).toEqual(['initiatives', 'cards'])
    expect(mine.flows.map((flow) => flow.order)).toEqual([0, 1])
  })

  it('withdraws a template that was stored for a portfolio', () => {
    const migrated = migrateState({
      boards: [],
      boardTemplates: [
        {
          id: 'old-portfolio',
          name: 'Portfolio flow',
          band: 'portfolio',
          flows: [{ key: 'i', kind: 'initiatives', name: 'Initiatives', order: 0 }],
          lanes: [{ key: 'p0', flowKey: 'i', parentKey: null, order: 0, name: 'Backlog', stage: 'backlog' }],
        },
      ],
    }) as { boardTemplates: { id: string; band: string }[] }
    // A portfolio has no design to keep, and the built-ins describe teams and programs only.
    expect(migrated.boardTemplates.some((t) => t.id === 'old-portfolio')).toBe(false)
    expect(migrated.boardTemplates.every((t) => t.band === 'team' || t.band === 'program')).toBe(true)
  })

  it('migrateState normalises the archived flags and leaves older boards working', () => {
    const migrated = migrateState({
      boards: [
        { id: 'x', name: 'X', band: 'team' }, // written before boards could be archived
        { id: 'y', name: 'Y', band: 'program', archived: false, archivedAt: 1 }, // stale falsy flags
        { id: 'z', name: 'Z', band: 'program', archived: true, archivedAt: 5 },
      ],
    }) as { boards: { id: string; archived?: boolean; archivedAt?: number }[] }
    expect('archived' in migrated.boards[0]).toBe(false)
    expect('archived' in migrated.boards[1]).toBe(false)
    expect('archivedAt' in migrated.boards[1]).toBe(false)
    expect(migrated.boards[2].archived).toBe(true)
    expect(migrated.boards[2].archivedAt).toBe(5)
  })

  it('an older save has no due date, and reads as work with no promise rather than failing', () => {
    // The field is optional, so there is no version bump and no backfill: a card written before it
    // existed simply carries none, and everything that reads a due date says nothing about it.
    const migrated = migrateState({
      boards: [],
      items: [{ id: 'old', title: 'Before due dates', typeId: 't-story', createdAt: 1 }],
    }) as { items: Item[] }
    expect(migrated.items).toHaveLength(1)
    expect(migrated.items[0].dueDate).toBeUndefined()
  })

  it('blocking is an explicit status recorded in the item log', () => {    expect(s().items.find((i) => i.id === 'st-email')?.blocked ?? false).toBe(false)
    s().blockItem('st-email', 'Waiting on gateway')
    const b = s().items.find((i) => i.id === 'st-email')!
    expect(b.blocked).toBe(true)
    expect(b.blockedReason).toBe('Waiting on gateway')
    expect(b.log?.some((e) => e.kind === 'blocked' && e.note === 'Waiting on gateway')).toBe(true)

    s().unblockItem('st-email')
    const u = s().items.find((i) => i.id === 'st-email')!
    expect(u.blocked).toBe(false)
    expect(u.blockedReason).toBeUndefined()
    expect(u.log?.some((e) => e.kind === 'unblocked')).toBe(true)

    s().addLogNote('st-email', 'note text')
    expect(s().items.find((i) => i.id === 'st-email')!.log?.some((e) => e.kind === 'noted' && e.note === 'note text')).toBe(true)
  })

  it('links are the only item-to-item dependency relationships', () => {
    const before = s().links.length
    expect(s().addDependency('st-signup-form', 'st-signup-design')).toBe(true)
    expect(s().links.length).toBe(before + 1)
    const link = s().links[s().links.length - 1]
    expect(link).toMatchObject({ from: 'st-signup-form', to: 'st-signup-design' })
    expect('status' in link).toBe(false) // links are immediate — no approval state
    // Duplicates are ignored.
    expect(s().addDependency('st-signup-form', 'st-signup-design')).toBe(false)
    expect(s().links.length).toBe(before + 1)
  })

  it('refuses dependencies on discovery options in both directions', () => {
    const before = s().links.length
    expect(s().addDependency('st-signup-form', 'st-ratelimit')).toBe(false)
    expect(s().addDependency('st-ratelimit', 'st-signup-form')).toBe(false)
    expect(s().links).toHaveLength(before)
    expect(s().items.find((i) => i.id === 'st-signup-form')!.log?.some((e) => e.kind === 'linked')).toBeFalsy()
  })

  it('refuses a dependency that runs along the decomposition, or closes a loop', () => {
    const before = s().links.length
    const logs = s().items.find((i) => i.id === 'st-email')!.log?.length ?? 0

    // `st-email` rolls up to `init-signup`: neither direction is a link between two items.
    expect(s().addDependency('init-signup', 'st-email')).toBe(false)
    expect(s().addDependency('st-email', 'init-signup')).toBe(false)
    // Itself is never a target.
    expect(s().addDependency('st-email', 'st-email')).toBe(false)
    // The fixture already has `st-email` waiting on `init-gateway`; the reverse would loop.
    expect(s().addDependency('st-email', 'init-gateway')).toBe(false)

    // A refusal writes nothing: no link, no history entry.
    expect(s().links).toHaveLength(before)
    expect(s().items.find((i) => i.id === 'st-email')!.log?.length ?? 0).toBe(logs)
  })

  it('migrateState moves legacy dependency edges into links, dropping rejected ones', () => {
    const legacy = {
      boards: [],
      edges: [
        { id: 'e1', kind: 'decomposition', from: 'p', to: 'c' },
        { id: 'e2', kind: 'dependency', from: 'a', to: 'b', dep: { status: 'confirmed', reason: 'r' } },
        { id: 'e3', kind: 'attribution', from: 'o', to: 'c' },
        { id: 'e4', kind: 'dependency', from: 'x', to: 'y', dep: { status: 'rejected' } },
      ],
    }
    const migrated = migrateState(legacy) as {
      edges: { id: string }[]
      links: { id: string; from: string; to: string; reason?: string }[]
    }
    expect(migrated.edges.map((e) => e.id)).toEqual(['e1', 'e3'])
    expect(migrated.links).toHaveLength(1)
    expect(migrated.links[0]).toMatchObject({ id: 'e2', from: 'a', to: 'b', reason: 'r' })
    expect('status' in migrated.links[0]).toBe(false)
  })

  it('migrateState keeps one objective per initiative, dropping the rest', () => {
    // State from before the rule: one initiative mapped to two objectives. The first is kept —
    // the choice that was made first — and the others were choices the model no longer offers.
    const migrated = migrateState({
      boards: [],
      edges: [
        { id: 'a', kind: 'attribution', from: 'obj-1', to: 'init-1' },
        { id: 'b', kind: 'attribution', from: 'obj-2', to: 'init-1' },
        { id: 'c', kind: 'attribution', from: 'obj-2', to: 'init-2' },
        { id: 'd', kind: 'decomposition', from: 'init-1', to: 'st-1' },
      ],
    }) as { edges: { id: string }[] }
    expect(migrated.edges.map((e) => e.id)).toEqual(['a', 'c', 'd'])
  })

  it('migrateState strips the removed link status from existing links', () => {
    const state = {
      links: [
        { id: 'l1', from: 'a', to: 'b', status: 'confirmed', reason: 'r' },
        { id: 'l2', from: 'c', to: 'd', status: 'rejected' },
      ],
    }
    const migrated = migrateState(state) as { links: { id: string; from: string; to: string; reason?: string }[] }
    expect(migrated.links.map((l) => l.id)).toEqual(['l1'])
    expect(migrated.links[0]).toMatchObject({ from: 'a', to: 'b', reason: 'r' })
    expect('status' in migrated.links[0]).toBe(false)
  })

  it('migrateState drops dependencies that touch a discovery option', () => {
    const migrated = migrateState({
      flows: [
        { id: 'f-disc', boardId: 'b', kind: 'discovery', name: 'Discovery', order: -1 },
        { id: 'f-cards', boardId: 'b', kind: 'cards', name: 'Cards', order: 0 },
      ],
      lanes: [
        { id: 'r-disc', boardId: 'b', parentId: null, order: 0, name: '', orientation: 'columns', flowId: 'f-disc' },
        { id: 'ideas', boardId: 'b', parentId: 'r-disc', order: 0, name: 'Ideas', stage: 'ideas', flowId: 'f-disc' },
        { id: 'r-cards', boardId: 'b', parentId: null, order: 0, name: '', orientation: 'columns', flowId: 'f-cards' },
        { id: 'doing', boardId: 'b', parentId: 'r-cards', order: 0, name: 'In Progress', stage: 'inProgress', flowId: 'f-cards' },
      ],
      placements: [
        { id: 'p-option', boardId: 'b', itemId: 'option', laneId: 'ideas' },
        { id: 'p-card', boardId: 'b', itemId: 'card-a', laneId: 'doing' },
        { id: 'p-card-b', boardId: 'b', itemId: 'card-b', laneId: 'doing' },
      ],
      links: [
        { id: 'keep', from: 'card-a', to: 'card-b' },
        { id: 'drop-option-waits', from: 'card-a', to: 'option' },
        { id: 'drop-waits-option', from: 'option', to: 'card-b' },
      ],
    }) as { links: { id: string }[] }
    expect(migrated.links.map((link) => link.id)).toEqual(['keep'])
  })

  it('migrateState splits the old shared tree into two independent workflows', () => {
    // A pre-v24 board: one lane tree with no `workflow`, initiatives placed inside it.
    const cardsOnly = s()
      .lanes.filter((l) => s().flows.find((f) => f.id === l.flowId)?.kind === 'cards')
      .map(({ flowId: _f, ...rest }) => rest)
    const ns = laneByName('b-nova', 'Not Started', 'cards')
    const legacy = {
      boards: s().boards,
      issueTypes: s().issueTypes,
      items: s().items,
      edges: s().edges,
      links: s().links,
      lanes: cardsOnly,
      placements: s().placements.map((p) => (p.itemId === 'init-welcome' ? { ...p, laneId: ns.id } : p)),
    }

    const migrated = migrateState(structuredClone(legacy) as never) as {
      boards: Board[]
      flows: { id: string; boardId: string; kind: FlowKind; name: string; order: number }[]
      lanes: Lane[]
      placements: Placement[]
    }

    // Every lane that existed is the cards workflow now…
    expect(migrated.lanes.filter((l) => migrated.flows.find((f) => f.id === l.flowId)?.kind === 'cards')).toHaveLength(cardsOnly.length)
    // …and each board gained the standard initiatives workflow: a root and four sections.
    for (const b of migrated.boards) {
      const init = migrated.lanes.filter(
        (l) => l.boardId === b.id && migrated.flows.find((f) => f.id === l.flowId)?.kind === 'initiatives',
      )
      expect(init).toHaveLength(4)
      expect(init.filter((l) => l.parentId !== null).map((l) => l.stage)).toEqual([
        'committed',
        'inProgress',
        'done',
      ])
      // One cell each — the default, not a copy of whatever the team did to its cards.
      expect(init.every((l) => l.parentId !== null || init.some((c) => c.parentId === l.id))).toBe(true)
    }
    // An initiative that named a card lane now names a section of its own flow.
    const placed = migrated.placements.find((p) => p.itemId === 'init-welcome')!
    expect(migrated.flows.find((f) => f.id === migrated.lanes.find((l) => l.id === placed.laneId)?.flowId)?.kind).toBe('initiatives')

    // …and the trees are flows now, named the way the migration says: one cards flow from the
    // lanes that were the shared tree, and one initiatives flow for every board.
    const cardsFlows = migrated.flows.filter((f) => f.kind === 'cards')
    expect(cardsFlows).toHaveLength(new Set(cardsOnly.map((l) => l.boardId)).size)
    expect(cardsFlows.every((f) => f.name === 'Cards')).toBe(true)
    expect(migrated.flows.filter((f) => f.kind === 'initiatives')).toHaveLength(migrated.boards.length)
    // Delivery flows keep order 0; the standard discovery added to Team and Program boards sits first.
    expect(migrated.flows.filter((f) => f.kind !== 'discovery').every((f) => f.order === 0)).toBe(true)
    expect(migrated.flows.filter((f) => f.kind === 'discovery').every((f) => f.order === -1)).toBe(true)
    // Every lane names a flow of its own board — nothing is left to be guessed at read time.
    expect(
      migrated.lanes.every((l) => migrated.flows.some((f) => f.id === l.flowId && f.boardId === l.boardId)),
    ).toBe(true)

    // Idempotent — a second pass adds nothing.
    const again = migrateState(structuredClone(migrated) as never) as { lanes: Lane[]; flows: unknown[] }
    expect(again.lanes).toHaveLength(migrated.lanes.length)
    expect(again.flows).toHaveLength(migrated.flows.length)
  })

  it('files a parent and its subtree away, and unfinished delivery work is cancelled rather than archived', () => {
    const before = rollupOf('init-signup', graph()).percent
    s().archiveItem('init-signup')
    for (const id of ['init-signup', 'st-signup-design', 'st-signup-form', 'st-email', 'st-sso', 'df-signup']) {
      expect(s().items.find((i) => i.id === id)?.archived).toBe(true)
    }
    // Each item is judged by its own state, not the group's: `st-signup-design` sits in Done, so it
    // is archived as finished, and everything else — the initiative included, because work below it
    // is not done — is discarded.
    expect(s().items.find((i) => i.id === 'st-signup-design')?.discarded).toBeUndefined()
    for (const id of ['init-signup', 'st-signup-form', 'st-email', 'st-sso', 'df-signup']) {
      expect(s().items.find((i) => i.id === id)?.discarded).toBe(true)
    }
    // Still in the hierarchy (so it appears in linked-issue lists), and rollup is unaffected.
    expect(decompositionChildren('init-signup', s().edges).length).toBe(5)
    expect(rollupOf('init-signup', graph()).percent).toBe(before)
    expect(s().items.find((i) => i.id === 'init-signup')!.log?.some((e) => e.kind === 'cancelled')).toBe(true)
    expect(s().items.find((i) => i.id === 'init-signup')!.log?.some((e) => e.kind === 'archived')).toBe(false)
    expect(s().items.find((i) => i.id === 'st-signup-design')!.log?.some((e) => e.kind === 'archived')).toBe(true)

    s().unarchiveItem('init-signup')
    expect(s().items.find((i) => i.id === 'init-signup')?.archived).toBe(false)
    expect(s().items.find((i) => i.id === 'st-email')?.archived).toBe(false)
    // Back in play, and the verdict goes with the filing: the next one asks again.
    expect(s().items.find((i) => i.id === 'init-signup')?.discarded).toBeUndefined()
    expect(s().items.find((i) => i.id === 'init-signup')!.log?.some((e) => e.kind === 'unarchived')).toBe(true)
  })

  it('keeps an optional reason on the filing entry, only on the item the person filed', () => {
    const reason = 'Superseded by the new onboarding programme'
    s().archiveItem('init-signup', reason)
    const root = s().items.find((i) => i.id === 'init-signup')!
    expect(root.log?.at(-1)).toMatchObject({ kind: 'cancelled', note: reason })
    // The cascade files the subtree, but the reason belongs to the item the person pressed.
    const child = s().items.find((i) => i.id === 'st-email')!
    expect(child.log?.at(-1)).toMatchObject({ kind: 'cancelled' })
    expect(child.log?.at(-1)?.note).toBeUndefined()
  })

  it('records card created and updated events, and leaves comments out', () => {
    const backlog = laneByName('b-atlas', 'Backlog')
    s().addCard({ boardId: 'b-atlas', typeId: 't-story', laneId: backlog.id, title: 'A watched change' })
    const created = s().boardActivity?.at(-1)
    expect(created).toMatchObject({ boardId: 'b-atlas', kind: 'card.created' })
    expect(created?.itemId).toBeTruthy()
    const id = created!.itemId!

    s().setItemFields(id, { title: 'A changed card' })
    const updated = s().boardActivity?.at(-1)
    expect(updated).toMatchObject({ boardId: 'b-atlas', kind: 'card.updated', itemId: id })

    const before = s().boardActivity?.length ?? 0
    s().addLogNote(id, 'A comment is conversation, not activity')
    expect(s().boardActivity?.length ?? 0).toBe(before)
  })

  it('coalesces typing into one card update, then records a new edit after the window', () => {
    const backlog = laneByName('b-atlas', 'Backlog')
    s().addCard({ boardId: 'b-atlas', typeId: 't-story', laneId: backlog.id, title: 'Typing' })
    const id = s().boardActivity!.at(-1)!.itemId!
    s().setItemFields(id, { title: 'Typed once' })
    const first = s().boardActivity!.filter((e) => e.kind === 'card.updated').at(-1)!
    s().setItemFields(id, { title: 'Typed twice' })
    const after = s().boardActivity!.filter((e) => e.kind === 'card.updated' && e.itemId === id)
    expect(after).toHaveLength(1)
    expect(after[0].id).toBe(first.id)
  })

  it('records a deletion anonymously and removes the card id from earlier events', () => {
    const backlog = laneByName('b-atlas', 'Backlog')
    s().addCard({ boardId: 'b-atlas', typeId: 't-story', laneId: backlog.id, title: 'To delete' })
    const id = s().boardActivity!.at(-1)!.itemId!
    s().setItemFields(id, { title: 'Still here' })
    s().deleteItem(id)

    const activity = s().boardActivity ?? []
    const deleted = activity.at(-1)!
    expect(deleted.kind).toBe('card.deleted')
    expect(deleted.itemId).toBeUndefined()
    expect(activity.some((event) => event.itemId === id)).toBe(false)
    // The deletion itself carries no title or snapshot, only the board and the actor/time.
    expect(deleted).not.toHaveProperty('summary')
  })

  it('merges a read page into the local stream, newest first, without duplicating a row', () => {
    const older = { id: 'e-old', boardId: 'b-atlas', at: 1_000, kind: 'card.updated' as const, itemId: 'st-email' }
    const newer = { id: 'e-new', boardId: 'b-atlas', at: 2_000, kind: 'board.updated' as const, summary: 'changed the board' }
    s().mergeBoardActivity([older, newer])
    s().mergeBoardActivity([{ ...older, at: 3_000 }])
    const stream = (s().boardActivity ?? []).filter((event) => event.id === 'e-old' || event.id === 'e-new')
    expect(stream.map((event) => event.id)).toEqual(['e-old', 'e-new'])
    expect(stream[0].at).toBe(3_000)
  })

  it('records a copied card as created, not as a move', () => {
    s().selectBoard('b-atlas')
    const copyId = s().duplicateCard('st-signup-form')!
    const activity = s().boardActivity ?? []
    expect(activity.filter((event) => event.itemId === copyId).map((event) => event.kind)).toEqual(['card.created'])
  })

  it('records a board design change as a board-level sentence', () => {
    const lane = laneByName('b-atlas', 'Backlog')
    s().renameLane(lane.id, 'Waiting')
    const last = s().boardActivity?.at(-1)
    expect(last).toMatchObject({ boardId: 'b-atlas', kind: 'board.updated' })
    expect(last?.summary).toContain('renamed the lane')
    expect(last).not.toHaveProperty('itemId')
  })

  it('refuses to restore a child while its parent is still filed away', () => {
    s().archiveItem('init-signup')
    // The child is filed with its parent, but restoring it alone would leave a live card under an
    // archived initiative. The store refuses and names the parent.
    s().unarchiveItem('st-email')
    expect(s().items.find((i) => i.id === 'st-email')?.archived).toBe(true)

    // Restoring the parent restores the subtree, and then the card is back in play.
    s().unarchiveItem('init-signup')
    expect(s().items.find((i) => i.id === 'st-email')?.archived).toBe(false)
  })

  it('archives finished work, and keeps the verdict the item had when it was filed', () => {
    const done = laneByName('b-atlas', 'Done')
    s().moveCard('st-email', 'b-atlas', done.id)
    s().archiveItem('st-email')
    const filed = s().items.find((i) => i.id === 'st-email')!
    expect(filed.archived).toBe(true)
    expect(filed.discarded).toBeUndefined()
    expect(filed.log?.some((e) => e.kind === 'archived')).toBe(true)
    expect(archiveOutcome(filed, graph())).toBe('completed')

    // A cancelled card is not re-read from the board later: moving it to Done afterwards does not
    // turn work nobody did into work that was finished.
    s().archiveItem('st-sso')
    s().moveCard('st-sso', 'b-atlas', done.id)
    expect(archiveOutcome(s().items.find((i) => i.id === 'st-sso')!, graph())).toBe('cancelled')
  })

  it('moving into Done stamps resolvedAt; moving out clears it', () => {
    const done = laneByName('b-atlas', 'Done')
    const ns = laneByName('b-atlas', 'Not Started')
    s().moveCard('st-email', 'b-atlas', done.id)
    expect(typeof s().items.find((i) => i.id === 'st-email')?.resolvedAt).toBe('number')
    s().moveCard('st-email', 'b-atlas', ns.id)
    expect(s().items.find((i) => i.id === 'st-email')?.resolvedAt ?? null).toBeNull()
  })

  it('finished work stays live until a person files it', () => {
    const done = laneByName('b-atlas', 'Done')
    s().moveCard('st-email', 'b-atlas', done.id)
    s().setItemFields('st-email', { resolvedAt: Date.now() - 30 * 86_400_000 })
    // A finished card older than any former week-long sweep stays live, and there is no sweep action.
    expect(s().items.find((i) => i.id === 'st-email')?.archived ?? false).toBe(false)
    expect('runAutoArchive' in s()).toBe(false)
    // A card that is not Done is never filed either.
    expect(s().items.find((i) => i.id === 'st-pricing-cache')?.archived ?? false).toBe(false)
  })

  it('moves sub-lanes within their top-level parent; top-level columns are fixed', () => {
    const root = rootLane(s().lanes, flow('b-atlas'))!
    const topNames = () => childrenOf(s().lanes, root.id).map((l) => l.name)
    // Top-level columns cannot move.
    expect(topNames()).toEqual(['Committed', 'In Progress', 'Done'])
    s().moveLane(laneByName('b-atlas', 'Not Started').id, -1)
    expect(topNames()).toEqual(['Committed', 'In Progress', 'Done'])

    // Sub-columns move within their top-level parent.
    const ip = laneByName('b-atlas', 'In Progress')
    const colNames = () => childrenOf(s().lanes, ip.id).map((l) => l.name)
    expect(colNames()).toEqual(['Dev', 'Test'])
    s().moveLane(laneByName('b-atlas', 'Dev').id, 1) // right
    expect(colNames()).toEqual(['Test', 'Dev'])
    s().moveLane(laneByName('b-atlas', 'Dev').id, 1) // already last → no-op
    expect(colNames()).toEqual(['Test', 'Dev'])
  })

  it('adds a column to a column split and a row to a row split', () => {
    const ip = laneByName('b-atlas', 'In Progress')
    const before = childrenOf(s().lanes, ip.id).length
    s().addLane(ip.id)
    const cols = childrenOf(s().lanes, ip.id)
    expect(cols.length).toBe(before + 1)
    expect(cols[cols.length - 1].name).toBe('Column 3')

    const ns = laneByName('b-atlas', 'Not Started')
    s().splitLane(ns.id, 'rows')
    expect(childrenOf(s().lanes, ns.id).map((r) => r.name)).toEqual(['Row 1', 'Row 2'])
    s().addLane(ns.id)
    expect(childrenOf(s().lanes, ns.id).map((r) => r.name)).toEqual(['Row 1', 'Row 2', 'Row 3'])
  })

  it('inserts a lane after a sibling and duplicates a subtree', () => {
    const ip = laneByName('b-atlas', 'In Progress')
    const colNames = () => childrenOf(s().lanes, ip.id).map((l) => l.name)
    expect(colNames()).toEqual(['Dev', 'Test'])

    s().insertLaneAfter(laneByName('b-atlas', 'Dev').id)
    expect(colNames()).toEqual(['Dev', 'Column 3', 'Test'])

    s().duplicateLane(laneByName('b-atlas', 'Dev').id)
    expect(colNames()).toEqual(['Dev', 'Dev copy', 'Column 3', 'Test'])

    // top-level columns are neither insertable nor cloneable
    const root = rootLane(s().lanes, flow('b-atlas'))!
    const topBefore = childrenOf(s().lanes, root.id).map((l) => l.name)
    s().insertLaneAfter(laneByName('b-atlas', 'Not Started').id)
    s().duplicateLane(laneByName('b-atlas', 'Not Started').id)
    expect(childrenOf(s().lanes, root.id).map((l) => l.name)).toEqual(topBefore)
  })

  it('a duplicated cell gets its own exit criterion ids, with the same texts', () => {
    const dev = laneByName('b-atlas', 'Dev')
    s().setLaneExitCriteria(dev.id, [{ id: 'k1', text: 'Reviewed' }, { id: 'k2', text: 'Paid' }])
    s().duplicateLane(dev.id)
    s().duplicateLane(dev.id)
    const copies = s().lanes.filter((l) => l.name === 'Dev copy')
    expect(copies).toHaveLength(2)
    const ids = copies.flatMap((l) => l.exitCriteria!.map((c) => c.id))
    expect(copies.every((l) => l.exitCriteria!.map((c) => c.text).join() === 'Reviewed,Paid')).toBe(true)
    expect(new Set([...ids, 'k1', 'k2']).size).toBe(6)
    expect(s().lanes.find((l) => l.id === dev.id)?.exitCriteria?.map((c) => c.id)).toEqual(['k1', 'k2'])
  })

  it('duplicates a container with its sub-lanes (structure, not cards)', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    s().splitLane(ns.id, 'columns')
    const c1 = childrenOf(s().lanes, ns.id)[0]
    s().splitLane(c1.id, 'rows')
    const sub = childrenOf(s().lanes, c1.id).length

    s().duplicateLane(c1.id)
    const cols = childrenOf(s().lanes, ns.id)
    expect(cols.length).toBe(3)
    const clone = cols[1]
    expect(clone.name).toBe(`${c1.name} copy`)
    expect(clone.id).not.toBe(c1.id)
    expect(childrenOf(s().lanes, clone.id).length).toBe(sub)
  })

  it('toggles container collapse (view state)', () => {
    const ip = laneByName('b-atlas', 'In Progress')
    expect(s().collapsedLanes[ip.id] ?? false).toBe(false)
    s().toggleCollapse(ip.id)
    expect(s().collapsedLanes[ip.id]).toBe(true)
    s().toggleCollapse(ip.id)
    expect(s().collapsedLanes[ip.id]).toBe(false)
  })

  it('a new card gets a non-initiative type (cards workflow, not initiatives)', () => {
    const typeId = defaultCardTypeId(s().issueTypes)!
    const lane = laneByName('b-atlas', 'Backlog')
    s().addCard({ boardId: 'b-atlas', typeId, laneId: lane.id, title: 'New card' })
    const created = s().items[s().items.length - 1]
    expect(s().issueTypes.find((t) => t.id === created.typeId)?.name).not.toBe('Initiative')
    expect(s().placements.some((p) => p.itemId === created.id && p.boardId === 'b-atlas' && p.laneId === lane.id)).toBe(true)
  })

  it('default card type is a board property; Initiative is never a card type', () => {
    const types = s().issueTypes
    expect(cardTypes(types).some((t) => t.name === 'Initiative')).toBe(false)
    expect(boardCardTypeId(s().boards.find((b) => b.id === 'b-atlas'), types)).toBe('t-story')

    s().setBoardDefaultCardType('b-atlas', 't-bug')
    expect(boardCardTypeId(s().boards.find((b) => b.id === 'b-atlas'), types)).toBe('t-bug')

    // Initiative is rejected as a default → falls back to the first card type
    s().setBoardDefaultCardType('b-atlas', 't-initiative')
    expect(boardCardTypeId(s().boards.find((b) => b.id === 'b-atlas'), types)).toBe('t-story')
  })

  it('a refused or unreachable attribution write restores the previous choice', async () => {
    const serves = () =>
      s()
        .edges.filter((e) => e.kind === 'attribution' && e.to === 'init-activation')
        .map((e) => e.from)
    expect(serves()).toEqual(['obj-activation'])

    const realFetch = globalThis.fetch
    useAuth.setState({ user: { id: 'u-1' } as never })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: 'Maya Blake has this card open' }), { status: 423 })),
    )
    try {
      s().setAttribution('init-activation', 'obj-reliability', true)
      expect(serves()).toEqual(['obj-reliability'])
      await vi.waitFor(() => expect(serves()).toEqual(['obj-activation']))

      s().setAttribution('init-activation', 'obj-activation', false)
      expect(serves()).toEqual([])
      await vi.waitFor(() => expect(serves()).toEqual(['obj-activation']))
    } finally {
      vi.stubGlobal('fetch', realFetch)
      useAuth.setState({ user: null })
    }
  })

  it('mapping and unmapping an objective never changes a decomposition edge', () => {
    const parents = () => s().edges.filter((e) => e.kind === 'decomposition')
    const before = parents()
    s().setAttribution('init-explore', 'obj-reliability', true)
    expect(s().edges.some((e) => e.kind === 'attribution' && e.from === 'obj-reliability' && e.to === 'init-explore')).toBe(true)
    expect(parents()).toEqual(before)
    s().setAttribution('init-explore', 'obj-reliability', false)
    expect(s().edges.some((e) => e.kind === 'attribution' && e.to === 'init-explore')).toBe(false)
    expect(parents()).toEqual(before)
  })

  it('an objective is served by a root initiative, wherever its board sits', () => {
    // A card can't be attributed: it inherits its initiative's objective.
    s().setAttribution('st-signup-form', 'obj-efficiency', true)
    expect(s().edges.some((e) => e.kind === 'attribution' && e.to === 'st-signup-form')).toBe(false)
    // A nested initiative inherits too — the outcome above it is the link.
    s().setAttribution('init-signup', 'obj-efficiency', true)
    expect(s().edges.some((e) => e.kind === 'attribution' && e.to === 'init-signup')).toBe(false)

    // A root initiative on a team board can be linked: no portfolio placement is needed. Detaching
    // it from its parent makes it an outcome of its own.
    s().setParent('init-onboarding', null)
    s().setAttribution('init-onboarding', 'obj-efficiency', true)
    expect(s().edges.some((e) => e.kind === 'attribution' && e.from === 'obj-efficiency' && e.to === 'init-onboarding')).toBe(true)

    // A mapped initiative stays a root: rolling it up under another would count the same work
    // under two outcomes, and make its own card disagree with the objective.
    s().setParent('init-onboarding', 'init-activation')
    expect(decompositionParent('init-onboarding', s().edges)).toBeUndefined()
    expect(s().edges.some((e) => e.kind === 'attribution' && e.to === 'init-onboarding')).toBe(true)
  })

  it('migrateState no longer drops an attribution to an initiative outside a portfolio board', () => {
    const migrated = migrateState({
      items: [{ id: 'i-team', title: 'A team outcome', typeId: 't-initiative', createdAt: 0 }],
      placements: [{ id: 'p', boardId: 'b-atlas', itemId: 'i-team', laneId: 'l' }],
      boards: [{ id: 'b-atlas', name: 'Team Atlas', band: 'team', description: '' }],
      issueTypes: [{ id: 't-initiative', name: 'Initiative', color: '#8b5cf6' }],
      edges: [{ id: 'e', kind: 'attribution', from: 'o-1', to: 'i-team' }],
    }) as { edges: { kind: string; to: string }[] }
    expect(migrated.edges.some((e) => e.kind === 'attribution' && e.to === 'i-team')).toBe(true)
  })

  it('a period is a record: named, given a window, and an objective is committed for it', () => {
    const id = s().addPeriod('FY27 Q2', '2027-04-01', '2027-06-30')!
    expect(s().periods.find((p) => p.id === id)).toEqual({
      id,
      name: 'FY27 Q2',
      start: '2027-04-01',
      end: '2027-06-30',
    })
    // Two periods with one name would be two windows a reader cannot tell apart in a select.
    expect(s().addPeriod('fy27 q2')).toBeUndefined()
    expect(s().periods.filter((p) => p.name.toLowerCase() === 'fy27 q2')).toHaveLength(1)

    // The window is the period's: setting it once is the deadline for every objective in it.
    s().updatePeriod(id, { end: '2027-07-15' })
    expect(s().periods.find((p) => p.id === id)!.end).toBe('2027-07-15')

    s().addObjective('Grow the base', id)
    const objective = s().objectives.at(-1)!
    expect(objective.periodId).toBe(id)
    expect(objective.order).toBe(0)
    // No score, no status and no date of its own: an objective is a title, a period and a place.
    expect(Object.keys(objective).sort()).toEqual(['id', 'order', 'periodId', 'title'])
  })

  it('reorders objectives inside one period, and leaves every other period alone', () => {
    const id = s().addPeriod('FY27 Q3')!
    s().addObjective('First', id)
    s().addObjective('Second', id)
    s().addObjective('Third', id)
    const peers = () =>
      s().objectives
        .filter((o) => o.periodId === id)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    const titles = () => peers().map((o) => o.title)
    const ids = peers().map((o) => o.id)

    expect(titles()).toEqual(['First', 'Second', 'Third'])
    expect(peers().map((o) => o.order)).toEqual([0, 1, 2])

    // Down then up; the order is always a contiguous rank, not a pair of swapped numbers.
    s().moveObjective(ids[2], -1)
    expect(titles()).toEqual(['First', 'Third', 'Second'])
    expect(peers().map((o) => o.order)).toEqual([0, 1, 2])
    s().moveObjective(ids[2], 1)
    expect(titles()).toEqual(['First', 'Second', 'Third'])

    // The ends are ends: a move past them is a no-op rather than a wrap.
    s().moveObjective(ids[0], -1)
    s().moveObjective(ids[2], 1)
    expect(titles()).toEqual(['First', 'Second', 'Third'])

    // Another period's reading is untouched by any of it.
    expect(s().objectives.filter((o) => o.periodId === 'p-fy26-q1').map((o) => o.title)).toEqual([
      'Grow activation',
      'Reduce cost-to-serve',
      'Improve reliability',
    ])
  })

  it('a period retires only when no objective is committed for it', () => {
    s().removePeriod('p-fy26-q1')
    expect(s().periods.some((p) => p.id === 'p-fy26-q1')).toBe(true)

    // An empty one is a leftover in a select, and goes.
    const empty = s().addPeriod('Empty window')!
    s().removePeriod(empty)
    expect(s().periods.some((p) => p.id === empty)).toBe(false)
  })

  it('moves an objective between periods and copies it with its key results into the next period', () => {
    s().selectBoard('b-strategy')
    const target = s().addPeriod('FY27 Q2', '2027-04-01', '2027-06-30')!
    s().addObjective('Existing next step', target)
    const beforeActivation = s().objectives.find((o) => o.id === 'obj-activation')!
    const beforeKeys = s().keyResults.filter((k) => k.objectiveId === 'obj-activation')

    // Moving keeps the objective's identity, relations and key results, and appends it to the
    // target period. The old period no longer lists it.
    s().moveObjectiveToPeriod('obj-activation', target)
    const moved = s().objectives.find((o) => o.id === 'obj-activation')!
    expect(moved.periodId).toBe(target)
    expect(moved.order).toBe(1)
    const nextPeers = s()
      .objectives.filter((o) => o.periodId === target)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    expect(nextPeers.map((o) => o.order)).toEqual([0, 1])
    expect(nextPeers[1].id).toBe('obj-activation')
    expect(s().keyResults.filter((k) => k.objectiveId === 'obj-activation')).toEqual(beforeKeys)

    // Moving again to the same period is a no-op.
    const snapshot = JSON.stringify(s().objectives)
    s().moveObjectiveToPeriod('obj-activation', target)
    expect(JSON.stringify(s().objectives)).toBe(snapshot)

    // Copying creates a new objective in the target period with its own copied key results and
    // leaves the source objective and its attribution untouched.
    const copyId = s().copyObjectiveToPeriod('obj-activation', target)!
    expect(copyId).not.toBe('obj-activation')
    const copy = s().objectives.find((o) => o.id === copyId)!
    expect(copy.title).toBe('Grow activation')
    expect(copy.periodId).toBe(target)
    expect(s().keyResults.filter((k) => k.objectiveId === copyId).map((k) => k.title)).toEqual(
      beforeKeys.map((k) => k.title),
    )
    expect(s().edges.some((e) => e.kind === 'attribution' && e.from === copyId)).toBe(false)
    expect(s().edges.some((e) => e.kind === 'attribution' && e.from === 'obj-activation')).toBe(true)
    expect(s().objectives.find((o) => o.id === 'obj-activation')?.title).toBe(beforeActivation.title)

    // Both actions participate in the Edit objectives draft and are committed or discarded with it.
    const saved = JSON.stringify({
      objectives: s().objectives,
      keyResults: s().keyResults,
    })
    s().beginObjectiveEdit()
    s().moveObjectiveToPeriod(copyId, 'p-fy26-q1' as string)
    s().copyObjectiveToPeriod('obj-efficiency', target)
    expect(JSON.stringify({ objectives: s().objectives, keyResults: s().keyResults })).toBe(saved)
    s().cancelObjectiveEdit()
    expect(JSON.stringify({ objectives: s().objectives, keyResults: s().keyResults })).toBe(saved)
  })

  it('Edit objectives edits a draft until Save commits or Cancel drops it', () => {
    // Fixture portfolio board b-strategy carries the objectives and attribution edges.
    s().selectBoard('b-strategy')
    const snapshot = () =>
      JSON.stringify({
        periods: s().periods,
        objectives: s().objectives,
        keyResults: s().keyResults,
        edges: s().edges,
      })
    const before = snapshot()

    s().beginObjectiveEdit()
    expect(s().objectiveDraft?.boardId).toBe('b-strategy')
    const periodId = s().addPeriod('Draft period', '2027-01-01', '2027-03-31')!
    s().addObjective('Draft objective', periodId)
    const draftObjective = s().objectiveDraft!.objectives.find((o) => o.title === 'Draft objective')!
    s().addKeyResult(draftObjective.id, 'Draft key result')
    s().updateObjective('obj-activation', { title: 'Draft title' })
    s().updatePeriod(periodId, { end: '2027-04-15' })

    // Everything stays in the draft; the live workspace and its edges are untouched.
    expect(snapshot()).toBe(before)
    expect(s().objectiveDraft!.objectives.find((o) => o.id === draftObjective.id)).toBeDefined()
    expect(s().objectiveDraft!.keyResults.some((k) => k.title === 'Draft key result')).toBe(true)
    expect(s().objectiveDraft!.periods.find((p) => p.id === periodId)?.end).toBe('2027-04-15')
    // Switching boards while drafting is refused until Save or Cancel.
    s().selectBoard('b-atlas')
    expect(s().boardId).toBe('b-strategy')

    s().cancelObjectiveEdit()
    expect(s().objectiveDraft).toBeNull()
    expect(snapshot()).toBe(before)

    // Saving a removal also removes its attribution edge; saving an unchanged draft is a no-op.
    s().beginObjectiveEdit()
    s().removeObjective('obj-activation')
    expect(snapshot()).toBe(before)
    s().saveObjectiveEdit()
    expect(s().objectiveDraft).toBeNull()
    expect(s().objectives.some((o) => o.id === 'obj-activation')).toBe(false)
    expect(s().edges.some((e) => e.kind === 'attribution' && e.from === 'obj-activation')).toBe(false)

    const saved = snapshot()
    s().beginObjectiveEdit()
    s().saveObjectiveEdit()
    expect(snapshot()).toBe(saved)
    expect(s().objectiveDraft).toBeNull()
  })

  it('migrateState turns a period label into a record, and drops the objective’s score', () => {
    const migrated = migrateState({
      objectives: [
        { id: 'o-1', title: 'A', period: 'FY26 Q4', status: 'active', score: 45 },
        { id: 'o-2', title: 'B', period: 'FY26 Q4', status: 'scored', score: 70 },
        { id: 'o-3', title: 'C', period: 'FY27 Q1', status: 'active' },
      ],
    }) as {
      objectives: { id: string; periodId: string; order?: number; score?: number; period?: string; status?: string }[]
      periods: { id: string; name: string; start?: string; end?: string }[]
    }
    expect(migrated.periods.map((p) => p.name)).toEqual(['FY26 Q4', 'FY27 Q1'])
    // No window is invented: nobody has told us when those quarters ran.
    expect(migrated.periods.every((p) => p.start === undefined && p.end === undefined)).toBe(true)

    const q4 = migrated.periods[0].id
    expect(migrated.objectives.map((o) => o.periodId)).toEqual([q4, q4, migrated.periods[1].id])
    // Ordering is backfilled inside each period, in the order the list already read.
    expect(migrated.objectives.map((o) => o.order)).toEqual([0, 1, 0])
    // Objective status is gone: its timing is its period, so old stored statuses are dropped.
    expect(migrated.objectives.every((o) => o.status === undefined)).toBe(true)
    expect(migrated.objectives.every((o) => o.score === undefined && o.period === undefined)).toBe(true)

    // A workspace already past v38 drops a persisted status too (v48).
    const current = migrateState({
      objectives: [{ id: 'o-1', title: 'A', periodId: 'p-1', status: 'archived', order: 0 }],
    }) as { objectives: { id: string; periodId: string; status?: string; order?: number }[] }
    expect(current.objectives).toEqual([{ id: 'o-1', title: 'A', periodId: 'p-1', order: 0 }])
  })

  it('a key result is a statement: an id, an objective and a title, and nothing to measure', () => {
    s().addKeyResult('obj-efficiency', 'Cut cost per tenant')
    const kr = s().keyResults.at(-1)!
    expect(Object.keys(kr).sort()).toEqual(['id', 'objectiveId', 'title'])
    expect(kr.objectiveId).toBe('obj-efficiency')

    // Rename it and remove it — the two other things a key result supports.
    s().updateKeyResult(kr.id, { title: 'Cut cost per tenant by a quarter' })
    expect(s().keyResults.find((k) => k.id === kr.id)!.title).toBe('Cut cost per tenant by a quarter')
    s().removeKeyResult(kr.id)
    expect(s().keyResults.some((k) => k.id === kr.id)).toBe(false)
  })

  it('migrateState drops the measurement fields from a key result and keeps its words', () => {
    const migrated = migrateState({
      keyResults: [
        { id: 'kr-1', objectiveId: 'obj-1', title: 'Signup completion 85%', target: '85%', current: '60%', progress: 60 },
      ],
    }) as { keyResults: { id: string; objectiveId: string; title: string; progress?: number; target?: string; current?: string }[] }
    expect(migrated.keyResults[0]).toEqual({ id: 'kr-1', objectiveId: 'obj-1', title: 'Signup completion 85%' })
    expect(migrated.keyResults[0].progress).toBeUndefined()
  })

  it('migrateState drops a card’s estimate, and any rollup size with it', () => {
    // The board stopped counting points: state written before that loses the field, so a number
    // the model no longer has cannot come back through a reload, an import or a backup.
    const migrated = migrateState({
      items: [
        { id: 'a', title: 'A', typeId: 't-story', createdAt: 0, size: 8 },
        { id: 'b', title: 'B', typeId: 't-story', createdAt: 0 },
        { id: 'c', title: 'C', typeId: 't-initiative', createdAt: 0, size: 13 },
      ],
    }) as unknown as { items: Record<string, unknown>[] }
    expect(migrated.items.map((i) => 'size' in i)).toEqual([false, false, false])
    // Everything else about the item survives untouched.
    expect(migrated.items[0]).toEqual({ id: 'a', title: 'A', typeId: 't-story', createdAt: 0 })
  })

  it('records who created an item, and will not restate it later', () => {
    s().selectBoard('b-atlas')
    s().setUser('u-mb')
    const lane = laneByName('b-atlas', 'Not Started').id
    s().addCard({ boardId: 'b-atlas', typeId: 't-story', laneId: lane, title: 'Made by Maya' })
    const made = s().items.find((i) => i.title === 'Made by Maya')!
    expect(made.createdById).toBe('u-mb')
    // The log says the same thing, because it is written from the same identity.
    expect(made.log?.find((e) => e.kind === 'created')?.by).toBe('u-mb')

    // An edit does not rewrite who made it, and a patch that carries a creator is ignored rather
    // than obeyed: it records an act that has already happened.
    s().setItemFields(made.id, { title: 'Made by Maya, edited', createdById: 'u-rk' } as never)
    const edited = s().items.find((i) => i.id === made.id)!
    expect(edited.title).toBe('Made by Maya, edited')
    expect(edited.createdById).toBe('u-mb')

    // A copy is made by whoever copies it. The fixture's card predates the record, so it has no
    // creator — and the copy made by u-mb still says who made it, which is the point of the field
    // being written at the door rather than read from the original.
    s().setUser('u-mb')
    expect(s().items.find((i) => i.id === 'st-signup-form')!.createdById).toBeUndefined()
    const copyId = s().duplicateCard('st-signup-form')!
    expect(s().items.find((i) => i.id === copyId)!.createdById).toBe('u-mb')
  })

  it('migrateState fills the creator from the item’s own log, and invents nobody', () => {
    const migrated = migrateState({
      items: [
        { id: 'a', title: 'A', typeId: 't-story', createdAt: 0, log: [{ id: 'l1', at: 0, kind: 'created', by: 'u-mb' }] },
        { id: 'b', title: 'B', typeId: 't-story', createdAt: 0, log: [{ id: 'l2', at: 0, kind: 'created' }] },
        { id: 'c', title: 'C', typeId: 't-story', createdAt: 0, createdById: 'u-rk' },
      ],
    }) as unknown as { items: Array<{ id: string; createdById?: string }> }
    expect(migrated.items.map((i) => i.createdById)).toEqual(['u-mb', undefined, 'u-rk'])
  })

  it('an initiative serves one objective: mapping it to a second moves it', () => {
    const serves = (itemId: string) =>
      s().edges.filter((e) => e.kind === 'attribution' && e.to === itemId).map((e) => e.from)

    s().setAttribution('init-explore', 'obj-efficiency', true)
    expect(serves('init-explore')).toEqual(['obj-efficiency'])
    // Choosing again replaces the choice — the same shape as `setParent`: at most one, and
    // nothing accumulates. The one it leaves is no longer served by it.
    s().setAttribution('init-explore', 'obj-activation', true)
    expect(serves('init-explore')).toEqual(['obj-activation'])
    expect(s().edges.some((e) => e.kind === 'attribution' && e.from === 'obj-efficiency' && e.to === 'init-explore')).toBe(false)
    // Choosing what it already serves changes nothing, rather than adding a second edge.
    s().setAttribution('init-explore', 'obj-activation', true)
    expect(serves('init-explore')).toEqual(['obj-activation'])
    // …and clearing leaves it serving none.
    s().setAttribution('init-explore', 'obj-activation', false)
    expect(serves('init-explore')).toEqual([])
  })

  it('deleting a card removes its placements, parent edge, links and attribution', () => {
    s().deleteItem('st-signup-form')
    expect(s().items.some((i) => i.id === 'st-signup-form')).toBe(false)
    expect(s().placements.some((p) => p.itemId === 'st-signup-form')).toBe(false)
    // its parent edge and its attribution edges are gone
    expect(s().edges.some((e) => e.to === 'st-signup-form' || e.from === 'st-signup-form')).toBe(false)
    // its link (st-signup-form → st-tour) is gone, but the other endpoint survives
    expect(s().links.some((l) => l.from === 'st-signup-form' || l.to === 'st-signup-form')).toBe(false)
    expect(s().items.some((i) => i.id === 'st-tour')).toBe(true)
  })

  it('deleting a parent leaves its children parentless', () => {
    s().deleteItem('init-signup')
    expect(s().items.some((i) => i.id === 'init-signup')).toBe(false)
    expect(decompositionParent('st-signup-form', s().edges)).toBeUndefined()
    expect(decompositionParent('st-email', s().edges)).toBeUndefined()
    expect(decompositionChildren('init-onboarding', s().edges)).not.toContain('init-signup')
  })

  it('WIP enforcement mode is a board property; block rejects a move that would exceed', () => {
    expect(s().boards.find((b) => b.id === 'b-atlas')?.wipEnforcement ?? 'visualize').toBe('visualize')
    s().setBoardWipEnforcement('b-atlas', 'block')
    expect(s().boards.find((b) => b.id === 'b-atlas')?.wipEnforcement).toBe('block')

    // Not Started has a WIP limit of 1 and already holds one card.
    const ns = laneByName('b-atlas', 'Not Started')
    const before = s().placements.find((p) => p.itemId === 'st-signup-form')?.laneId
    s().moveCard('st-signup-form', 'b-atlas', ns.id)
    expect(s().placements.find((p) => p.itemId === 'st-signup-form')?.laneId).toBe(before) // blocked

    // Visualize allows the same move.
    s().setBoardWipEnforcement('b-atlas', 'visualize')
    s().moveCard('st-signup-form', 'b-atlas', ns.id)
    expect(s().placements.find((p) => p.itemId === 'st-signup-form')?.laneId).toBe(ns.id)

    // Only a team board has cards flows for a policy to govern. A program's linked cards bands
    // follow their owning boards, so setting a program's WIP policy is refused and the program
    // does not gain one.
    const program = s().boards.find((b) => b.id === 'b-delivery')!
    const policyBefore = program.wipEnforcement
    s().setBoardWipEnforcement('b-delivery', 'justify')
    expect(s().boards.find((b) => b.id === 'b-delivery')?.wipEnforcement).toBe(policyBefore)
  })

  it('global search matches by title, and nothing on an empty query', () => {
    expect(searchItems(s().items, 'gateway').map((i) => i.id)).toContain('init-gateway')
    expect(searchItems(s().items, 'email').map((i) => i.id)).toContain('st-email')
    expect(searchItems(s().items, '   ')).toEqual([])
    expect(searchItems(s().items, 'zzzzzz')).toEqual([])
  })

  it('filters: the panel and the item panel share one slot; type toggles are additive', () => {
    s().openItem('st-email')
    expect(s().selectedItemId).toBe('st-email')

    s().toggleFilters()
    expect(s().showFilters).toBe(true)
    expect(s().selectedItemId).toBe(null) // opening filters dismissed the card

    s().toggleFilterType('t-bug')
    s().toggleFilterType('t-spike')
    expect([...s().filters.typeIds].sort()).toEqual(['t-bug', 't-spike'])
    s().toggleFilterType('t-bug')
    expect(s().filters.typeIds).toEqual(['t-spike'])

    s().setFilters({ blocked: true, unassigned: true })
    expect(s().filters).toMatchObject({ typeIds: ['t-spike'], blocked: true, overdue: false, unassigned: true })

    s().openItem('st-email')
    expect(s().showFilters).toBe(false) // opening a card dismissed the panel
    expect(s().selectedItemId).toBe('st-email')

    s().clearFilters()
    expect(s().filters).toEqual(NO_FILTERS)
  })

  it('checklists live inside a card and never count as work', () => {
    const done = laneByName('b-atlas', 'Done')
    const before = laneCardCount(s().lanes, s().placements, done.id)
    const rollBefore = rollupOf('init-signup', graph()).total
    const placementsBefore = s().placements.length
    const check = (id: string) => s().items.find((i) => i.id === id)!.checklist!

    s().addChecklistItem('st-signup-design', 'Write copy')
    s().addChecklistItem('st-signup-design', 'Wire the API')
    expect(check('st-signup-design').map((c) => c.text)).toEqual(['Write copy', 'Wire the API'])

    // A blank add is ignored.
    s().addChecklistItem('st-signup-design', '   ')
    expect(check('st-signup-design').length).toBe(2)

    // Check/uncheck.
    s().toggleChecklistItem('st-signup-design', check('st-signup-design')[0].id)
    expect(check('st-signup-design')[0].done).toBe(true)
    expect(checklistProgress(s().items.find((i) => i.id === 'st-signup-design'))).toEqual({ done: 1, total: 2 })

    // Reorder.
    s().moveChecklistItem('st-signup-design', check('st-signup-design')[0].id, 1)
    expect(check('st-signup-design').map((c) => c.text)).toEqual(['Wire the API', 'Write copy'])

    // Delete.
    s().removeChecklistItem('st-signup-design', check('st-signup-design')[0].id)
    expect(check('st-signup-design').map((c) => c.text)).toEqual(['Write copy'])

    // Never schedulable: lane counts, rollup and placements are unchanged.
    expect(laneCardCount(s().lanes, s().placements, done.id)).toBe(before)
    expect(rollupOf('init-signup', graph()).total).toBe(rollBefore)
    expect(s().placements.length).toBe(placementsBefore)
  })

  it('duplicating a card copies its shape, never its state', () => {
    s().selectBoard('b-atlas')
    const src = s().items.find((i) => i.id === 'st-signup-form')!
    // Everything a copy must not inherit, put on the original first.
    s().setItemFields(src.id, {
      description: 'Prompt: who is exposed, and to what?',
      priority: 'high',
      targetStartDate: '2026-10-01',
      targetEndDate: '2026-11-30',
      blocked: true,
      blockedReason: 'waiting on legal',
      resolvedAt: Date.now(),
    })
    s().setParent(src.id, 'init-signup')
    s().addDependency('st-sso', src.id)

    const copyId = s().duplicateCard(src.id)!
    const copy = s().items.find((i) => i.id === copyId)!

    // A distinct record of the same shape.
    expect(copyId).not.toBe(src.id)
    expect(copy.title).toBe('Build signup form copy')
    expect(copy.typeId).toBe(src.typeId)
    expect(copy.description).toBe('Prompt: who is exposed, and to what?')

    // None of the original's commitments come with it.
    const absent: (keyof Item)[] = ['assignees', 'priority', 'blocked', 'blockedReason', 'targetStartDate', 'targetEndDate', 'dueDate', 'resolvedAt', 'lastMoveReason', 'archived', 'archivedAt']
    for (const key of absent) expect(copy[key]).toBeUndefined()

    // A copied checklist is a fresh set of steps, never a set already ticked.
    expect(src.checklist!.some((c) => c.done)).toBe(true)
    expect(copy.checklist!.map((c) => c.text)).toEqual(src.checklist!.map((c) => c.text))
    expect(copy.checklist!.every((c) => !c.done)).toBe(true)
    expect(copy.checklist!.some((c) => src.checklist!.some((o) => o.id === c.id))).toBe(false)

    // A new record: its creation and nothing else, no parent, no dependency, one placement.
    expect(copy.log!.map((l) => l.kind)).toEqual(['created'])
    expect(decompositionParent(copyId, s().edges)).toBeUndefined()
    expect(s().links.some((l) => l.from === copyId || l.to === copyId)).toBe(false)
    expect(s().placements.filter((p) => p.itemId === copyId).length).toBe(1)
  })

  it('a copy lands in the original\'s cell, directly below it — and nowhere when there is no cell', () => {
    s().selectBoard('b-atlas')
    const lane = s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')!.laneId
    const before = placementsInOrder(s().placements, lane).map((p) => p.itemId)

    const copyId = s().duplicateCard('st-signup-form')!
    const ordered = placementsInOrder(s().placements, lane)
    expect(ordered.map((p) => p.itemId).indexOf(copyId)).toBe(ordered.map((p) => p.itemId).indexOf('st-signup-form') + 1)
    // The lane's order is otherwise untouched, and its ranks are a clean 0..n-1.
    expect(ordered.map((p) => p.itemId).filter((id) => id !== copyId)).toEqual(before)
    expect(ordered.map((p) => p.rank)).toEqual(ordered.map((_, i) => i))

    // Nothing copied is left half-made: no cell means no record at all.
    const items = s().items.length
    expect(s().duplicateCard('nothing-like-this')).toBeUndefined()
    // An initiative is not a card: its section is derived from the work below, so a copied
    // one would be placed in a cell it cannot read in.
    expect(s().duplicateCard('init-signup')).toBeUndefined()
    s().selectBoard('b-nova')
    expect(s().duplicateCard('st-signup-form')).toBeUndefined()
    // And not while the board is being designed: Cancel would drop the placement the copy
    // landed in and leave the card itself behind.
    s().selectBoard('b-atlas')
    s().beginEdit()
    expect(s().duplicateCard('st-signup-form')).toBeUndefined()
    s().cancelEdit()
    expect(s().items.length).toBe(items)
  })

  it('the design is four lists now: the flows are persisted, imported and rolled back with it', () => {
    // Persisted: a reload has to know which tree each lane is in.
    expect(persistedSlice(s()).flows?.map((f) => `${f.boardId}:${f.kind}:${f.name}`)).toEqual(
      s().flows.map((f) => `${f.boardId}:${f.kind}:${f.name}`),
    )
    // An edit-mode cancel restores the flows with the lanes that name them, not just the lanes.
    s().beginEdit()
    useStore.setState({ flows: [] })
    s().cancelEdit()
    expect(s().flows.length).toBeGreaterThan(0)
    expect(s().lanes.every((l) => s().flows.some((f) => f.id === l.flowId))).toBe(true)
  })

  it('the draft reads unchanged until the design actually differs, and unchanged again when it is undone', () => {
    // The comparison Save in the bar reads: the snapshot against the live slices.
    const design = () => ({ boards: s().boards, flows: s().flows, lanes: s().lanes, placements: s().placements, boardId: s().boardId })
    expect(draftChanged(null, design())).toBe(false)
    s().selectBoard('b-atlas')
    s().beginEdit()
    expect(draftChanged(s().draft, design())).toBe(false)

    // A re-commit of the same name rebuilds the lane without changing it: still unchanged.
    const lane = laneByName('b-atlas', 'Backlog')
    s().renameLane(lane.id, lane.name)
    expect(draftChanged(s().draft, design())).toBe(false)

    s().renameLane(lane.id, 'Development')
    expect(draftChanged(s().draft, design())).toBe(true)
    s().renameLane(lane.id, lane.name)
    expect(draftChanged(s().draft, design())).toBe(false)
    s().cancelEdit()
  })

  it('refuses to switch boards while a board design is open', () => {
    s().selectBoard('b-atlas')
    s().beginEdit()
    expect(s().editMode).toBe(true)

    s().selectBoard('b-nova')
    expect(s().boardId).toBe('b-atlas')
    expect(s().editMode).toBe(true)

    s().cancelEdit()
    s().selectBoard('b-nova')
    expect(s().boardId).toBe('b-nova')
  })

  it('edit mode is a team’s and a programme’s — a portfolio has no design to open', () => {
    // A portfolio's shape is its objectives, made in the strategy map, so edit mode is refused
    // rather than offered and found empty.
    s().selectBoard('b-strategy')
    s().beginEdit()
    expect(s().editMode).toBe(false)

    // Both designing bands still open it: a programme arranges its initiatives sections by hand.
    s().selectBoard('b-lob')
    s().beginEdit()
    expect(s().editMode).toBe(true)
    s().cancelEdit()
    s().selectBoard('b-atlas')
    s().beginEdit()
    expect(s().editMode).toBe(true)
    s().cancelEdit()
  })

  it('a new portfolio opens without edit mode; a new board that is designed opens in it', () => {
    s().addBoard('Another strategy', 'portfolio')
    expect(s().editMode).toBe(false)
    s().addBoard('Another team', 'team')
    expect(s().editMode).toBe(true)
    s().cancelEdit()
  })

  it('a copy is created rather than moved: landing in Done does not tick it resolved', () => {
    s().selectBoard('b-atlas')
    // Seeded in Atlas' Done column, with no checklist.
    expect(effectiveStage(s().lanes, s().placements.find((p) => p.itemId === 'st-signup-design')!.laneId)).toBe('done')
    const copyId = s().duplicateCard('st-signup-design')!
    const copy = s().items.find((i) => i.id === copyId)!
    expect(copy.resolvedAt).toBeUndefined()
    expect(copy.checklist).toBeUndefined()
  })

  it('boundary: toggling selects an external dependency; changing board clears it', () => {
    s().toggleBoundary('init-gateway')
    expect(s().boundaryId).toBe('init-gateway')
    s().toggleBoundary('init-gateway')
    expect(s().boundaryId).toBe(null)

    s().toggleBoundary('init-gateway')
    s().selectBoard('b-nova')
    expect(s().boundaryId).toBe(null)
  })

  it('the dependency badge opens Hierarchy with the item’s own connections', () => {
    s().openItem('st-email')
    expect(s().panelTab).toBe('overview')

    s().openItemDependencies('st-email')
    expect(s().selectedItemId).toBe('st-email')
    expect(s().panelTab).toBe('hierarchy')
    expect(s().connectionScopeId).toBe('st-email')

    // Closing the panel ends the scoped reading, and the next door opens on Overview again.
    s().openItem(null)
    expect(s().connectionScopeId).toBe(null)
    s().openItem('st-email')
    expect(s().panelTab).toBe('overview')
  })

  it('an initiative’s hierarchy badge scopes the lens and keeps its drawer closed', () => {
    s().selectBoard('b-atlas')
    s().openItemDependencies('init-signup')
    expect(s().selectedItemId).toBe(null)
    expect(s().connectionScopeId).toBe('init-signup')

    // Pressing it again clears the scoped lens; no drawer was ever opened.
    s().openItemDependencies('init-signup')
    expect(s().selectedItemId).toBe(null)
    expect(s().connectionScopeId).toBe(null)

    // A card drawer open beside it is closed so the board's hierarchy stays visible.
    s().openItem('st-email')
    s().openItemDependencies('init-signup')
    expect(s().selectedItemId).toBe(null)
    expect(s().connectionScopeId).toBe('init-signup')
  })

  it('the same connections badge closes its drawer and scoped reading', () => {
    s().openItemDependencies('st-email')
    expect(s().selectedItemId).toBe('st-email')
    expect(s().connectionScopeId).toBe('st-email')

    // The second press is the way out: the drawer is dismissed and the lens ends.
    s().openItemDependencies('st-email')
    expect(s().selectedItemId).toBe(null)
    expect(s().connectionScopeId).toBe(null)
    expect(s().panelTab).toBe('overview')

    // A different card's badge replaces the reading rather than closing it.
    s().openItemDependencies('st-email')
    s().openItemDependencies('st-sso')
    expect(s().selectedItemId).toBe('st-sso')
    expect(s().connectionScopeId).toBe('st-sso')
  })

  it('multi-select: shift+click seeds from the open card; bulk actions apply', () => {
    s().selectBoard('b-atlas')
    // A card is open; shift+click a second → group of two, panel closed.
    s().openItem('st-email')
    s().toggleMultiSelect('st-sso')
    expect([...s().multiSelect].sort()).toEqual(['st-email', 'st-sso'])
    expect(s().selectedItemId).toBe(null)

    // Shift+click again removes it from the group.
    s().toggleMultiSelect('st-email')
    expect(s().multiSelect).toEqual(['st-sso'])

    // Bulk: type, assign (additive), move.
    s().setItemsType(['st-sso'], 't-bug')
    expect(s().items.find((i) => i.id === 'st-sso')?.typeId).toBe('t-bug')
    s().addItemsAssignee(['st-sso'], 'u-mb')
    s().addItemsAssignee(['st-sso'], 'u-mb') // deduped, same person
    s().addItemsAssignee(['st-sso'], 'u-rk') // an existing user, reused
    const st = () => s().items.find((i) => i.id === 'st-sso')!
    const names = (st().assignees ?? []).map((id) => s().users.find((u) => u.id === id)?.name)
    expect(names).toEqual(['Maya Blake', 'Riley Kim'])
    s().clearItemsAssignees(['st-sso'])
    expect(st().assignees).toBeUndefined()

    const done = laneByName('b-atlas', 'Done')
    s().moveCardsToLane(['st-sso'], done.id)
    expect(s().placements.find((p) => p.itemId === 'st-sso' && p.boardId === 'b-atlas')?.laneId).toBe(done.id)
    expect(s().items.find((i) => i.id === 'st-sso')?.resolvedAt).toBeTruthy() // entering Done starts the clock

    // Initiative is never a card type.
    s().setItemsType(['st-sso'], 't-initiative')
    expect(s().items.find((i) => i.id === 'st-sso')?.typeId).toBe('t-bug')

    // Opening a card clears the group.
    s().openItem('st-email')
    expect(s().multiSelect).toEqual([])
  })

  it('a multi-select group is cards or initiatives, never both', () => {
    s().selectBoard('b-atlas')

    // An initiative is open, but shift-clicking a card starts a card group from the card rather
    // than dragging the initiative into it.
    s().openItem('init-signup')
    s().toggleMultiSelect('st-email')
    expect(s().multiSelect).toEqual(['st-email'])

    s().toggleMultiSelect('st-sso')
    expect([...s().multiSelect].sort()).toEqual(['st-email', 'st-sso'])

    // The other kind cannot join a group that has already chosen its kind.
    s().toggleMultiSelect('init-signup')
    expect([...s().multiSelect].sort()).toEqual(['st-email', 'st-sso'])

    // The same rule from the other direction: an initiative group refuses a card.
    s().clearMultiSelect()
    s().toggleMultiSelect('init-signup')
    expect(s().multiSelect).toEqual(['init-signup'])
    s().toggleMultiSelect('st-email')
    expect(s().multiSelect).toEqual(['init-signup'])
  })

  it('adds a person by id, and never creates one from a name', () => {
    const card = 'st-signup-form'
    const before = s().users.length
    // An id the directory does not hold is refused; nothing is minted and nothing is assigned.
    s().addAssignee(card, 'nobody-by-that-id')
    expect(s().users.length).toBe(before)
    expect(s().items.find((i) => i.id === card)!.assignees ?? []).not.toContain('nobody-by-that-id')

    s().addAssignee(card, 'u-rk')
    expect(s().items.find((i) => i.id === card)!.assignees).toContain('u-rk')
    // Adding the same person again changes nothing.
    const rev = s().items.find((i) => i.id === card)!.rev
    s().addAssignee(card, 'u-rk')
    expect(s().items.find((i) => i.id === card)!.rev).toBe(rev)
  })

  it('a lane is ordered by rank, and reordering renumbers it cleanly', () => {
    const dev = laneByName('b-atlas', 'Dev')
    const done = laneByName('b-atlas', 'Done')
    const order = () => placementsInOrder(s().placements, dev.id).map((p) => p.itemId)

    s().moveCard('st-email', 'b-atlas', dev.id)
    s().moveCard('st-sso', 'b-atlas', dev.id)
    // Arriving ranks last, including past the seed card that predates rank.
    expect(order()).toEqual(['st-signup-form', 'st-email', 'st-sso'])

    // Reordering renumbers the whole lane to a clean sequence.
    s().moveCardToIndex('st-sso', 'b-atlas', dev.id, 1)
    expect(order()).toEqual(['st-signup-form', 'st-sso', 'st-email'])
    const ranks = placementsInOrder(s().placements, dev.id).map((p) => p.rank)
    expect(ranks).toEqual([0, 1, 2])

    // A cross-lane move appends to the target lane.
    s().moveCard('st-email', 'b-atlas', done.id)
    expect(placementsInOrder(s().placements, dev.id).map((p) => p.itemId)).toEqual(['st-signup-form', 'st-sso'])
    const doneOrder = placementsInOrder(s().placements, done.id).map((p) => p.itemId)
    expect(doneOrder[doneOrder.length - 1]).toBe('st-email')

  })

  it('a card lands at the position it was dropped in', () => {
    s().selectBoard('b-atlas')
    const dev = laneByName('b-atlas', 'Dev')
    const done = laneByName('b-atlas', 'Done')
    const devOrder = () => placementsInOrder(s().placements, dev.id).map((p) => p.itemId)

    s().moveCard('st-email', 'b-atlas', dev.id)
    s().moveCard('st-sso', 'b-atlas', dev.id)
    expect(devOrder()).toEqual(['st-signup-form', 'st-email', 'st-sso'])

    // The index counts the cards already there, without the one being placed.
    s().moveCardToIndex('st-sso', 'b-atlas', dev.id, 0)
    expect(devOrder()).toEqual(['st-sso', 'st-signup-form', 'st-email'])

    // The gaps either side of a card are one place, so they are one index — not a drop
    // 'below A' that renders differently from a drop 'above B'.
    s().moveCardToIndex('st-sso', 'b-atlas', dev.id, 1)
    expect(devOrder()).toEqual(['st-signup-form', 'st-sso', 'st-email'])
    s().moveCardToIndex('st-sso', 'b-atlas', dev.id, 2)
    expect(devOrder()).toEqual(['st-signup-form', 'st-email', 'st-sso'])

    // The end of the lane is reachable, which it was not when a drop could only ever insert
    // before a card.
    s().moveCardToIndex('st-signup-form', 'b-atlas', dev.id, 2)
    expect(devOrder()).toEqual(['st-email', 'st-sso', 'st-signup-form'])
    // Past the end is the end, not an error.
    s().moveCardToIndex('st-signup-form', 'b-atlas', dev.id, 99)
    expect(devOrder()).toEqual(['st-email', 'st-sso', 'st-signup-form'])

    // A card dropped into another lane lands there, at that position.
    s().moveCardToIndex('st-email', 'b-atlas', done.id, 0)
    expect(devOrder()).toEqual(['st-sso', 'st-signup-form'])
    expect(placementsInOrder(s().placements, done.id).map((p) => p.itemId)[0]).toBe('st-email')
  })

  it('a cross-lane move with an index lands there without a second position write', () => {
    s().selectBoard('b-atlas')
    const dev = laneByName('b-atlas', 'Dev')
    const done = laneByName('b-atlas', 'Done')
    s().moveCard('st-email', 'b-atlas', dev.id)
    s().moveCard('st-sso', 'b-atlas', dev.id)
    expect(placementsInOrder(s().placements, dev.id).map((p) => p.itemId)).toEqual([
      'st-signup-form',
      'st-email',
      'st-sso',
    ])

    const item = s().items.find((i) => i.id === 'st-email')!
    const logLength = item.log?.length ?? 0
    expect(s().moveCard('st-email', 'b-atlas', done.id, { index: 0 })).toBe(true)
    expect(placementsInOrder(s().placements, done.id).map((p) => p.itemId)[0]).toBe('st-email')
    expect(s().items.find((i) => i.id === 'st-email')!.log?.length).toBe(logLength + 1)
  })

  it('a bulk move keeps the selection in its relative order', () => {
    // Bulk move acts on the current board, so the test has to be on it.
    s().selectBoard('b-atlas')
    const done = laneByName('b-atlas', 'Done')
    s().moveCardsToLane(['st-email', 'st-sso'], done.id)
    const order = placementsInOrder(s().placements, done.id).map((p) => p.itemId)
    expect(order).toContain('st-email')
    expect(order).toContain('st-sso')
    expect(order.indexOf('st-email')).toBeLessThan(order.indexOf('st-sso'))
  })

  it('a bulk drag lands the block at the drop position, in the order given', () => {
    s().selectBoard('b-atlas')
    const done = laneByName('b-atlas', 'Done')
    expect(s().moveCardsToLane(['st-email', 'st-sso'], done.id, 0)).toBe(true)
    const order = placementsInOrder(s().placements, done.id).map((p) => p.itemId)
    expect(order.slice(0, 2)).toEqual(['st-email', 'st-sso'])
  })

  it('a group that would breach a block lane is refused as a whole', () => {
    s().selectBoard('b-atlas')
    const dev = laneByName('b-atlas', 'Dev')
    s().setBoardWipEnforcement('b-atlas', 'block')
    s().setLaneWip(dev.id, placementsInOrder(s().placements, dev.id).length + 1)
    const before = s().placements.map((p) => ({ id: p.id, laneId: p.laneId, rank: p.rank }))

    expect(s().moveCardsToLane(['st-email', 'st-sso'], dev.id)).toBe(false)
    // The first card would have fitted; the group did not, and nothing was written.
    expect(s().placements.map((p) => ({ id: p.id, laneId: p.laneId, rank: p.rank }))).toEqual(before)
  })

  it('a drop that stays in its lane keeps the arrival clock', () => {
    const stamp = (id: string) => s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')?.laneEnteredAt
    const lane = laneByName('b-atlas', 'Not Started')
    const before = stamp('st-email')
    expect(before).toBeTruthy()

    // The drag path: the same lane, a new position.
    s().moveCardToIndex('st-email', 'b-atlas', lane.id, 0)
    expect(stamp('st-email')).toBe(before)
    // The keyboard reorder and the bulk move use the same write, and keep it too.
    s().reorderCard('st-email', 1)
    expect(stamp('st-email')).toBe(before)
    s().moveCardsToLane(['st-email'], lane.id)
    expect(stamp('st-email')).toBe(before)
    // Entering another lane is still an arrival, and stamps.
    s().moveCard('st-email', 'b-atlas', laneByName('b-atlas', 'Dev').id)
    expect(stamp('st-email')).not.toBe(before)
  })

  it('every path that moves a card stamps when it arrived', () => {
    const stamp = (id: string) => s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')?.laneEnteredAt
    const dev = laneByName('b-atlas', 'Dev')
    const done = laneByName('b-atlas', 'Done')

    // Most seeded placements predate the clock, so they carry no age — which is the honest
    // 'unknown', not zero. The few the seed backdates carry real stamps: Not Started has
    // held Email verification for about a month.
    expect(stamp('df-signup')).toBeUndefined()
    expect(stamp('st-email')).toBeTruthy()

    // A move stamps.
    s().moveCard('st-email', 'b-atlas', dev.id)
    const moved = stamp('st-email')
    expect(moved).toBeTruthy()

    // And a later move re-stamps. Two moves in the same millisecond share a timestamp, so
    // this asserts the stamp is refreshed rather than that it differs.
    s().moveCard('st-email', 'b-atlas', done.id)
    expect(stamp('st-email')!).toBeGreaterThanOrEqual(moved!)

    // Removing a lane relocates its cards, and they are stamped on arrival too.
    const ns = laneByName('b-atlas', 'Not Started')
    s().splitLane(ns.id, 'rows')
    expect(stamp('st-email')).toBeTruthy()

    // A new card is stamped at birth.
    s().addCard({ boardId: 'b-atlas', typeId: 't-story', laneId: done.id, title: 'Fresh' })
    const fresh = s().items[s().items.length - 1]
    expect(stamp(fresh.id)).toBeTruthy()
  })

  it('a card keeps the history of its journey: a move is recorded where it happened', () => {
    s().selectBoard('b-atlas')
    const moved = (id: string) => (s().items.find((i) => i.id === id)!.log ?? []).filter((e) => e.kind === 'moved')
    const laneId = (name: string) => laneByName('b-atlas', name).id
    const ns = laneId('Not Started')
    const dev = laneId('Dev')

    // A card carrying no log at all still records: the history starts where the card is.
    expect(s().items.find((i) => i.id === 'df-signup')!.log).toBeUndefined()
    s().moveCard('df-signup', 'b-atlas', ns)
    expect(moved('df-signup').map((e) => e.note)).toEqual(['Test → Committed'])
    expect(moved('df-signup')[0]).toMatchObject({ fromLaneId: laneId('Test'), toLaneId: ns })

    // Landing where it already is is an arrangement, not a move: nothing is written.
    s().moveCard('df-signup', 'b-atlas', ns)
    s().moveCardToIndex('df-signup', 'b-atlas', ns, 0)
    expect(moved('df-signup').length).toBe(1)

    // A drag into another cell is a move, and the entry names both ends as they were then.
    s().moveCardToIndex('df-signup', 'b-atlas', dev, 0)
    expect(moved('df-signup').map((e) => e.note)).toEqual(['Test → Committed', 'Committed → Dev'])

    // History is what was true then: renaming the lane afterwards does not rewrite it.
    s().renameLane(dev, 'Development')
    expect(moved('df-signup').at(-1)!.note).toBe('Committed → Dev')
    expect(s().lanes.find((l) => l.id === dev)!.name).toBe('Development')

    // A bulk move is a journey for each card in it.
    s().moveCardsToLane(['df-signup', 'st-sso'], ns)
    expect(moved('df-signup').at(-1)!.note).toBe('Development → Committed')
    expect(moved('st-sso').at(-1)!.note).toBe('Test → Committed')
  })

  it('an initiative records its moves within its section too', () => {
    s().selectBoard('b-nova')
    const moved = () => (s().items.find((i) => i.id === 'init-welcome')!.log ?? []).filter((e) => e.kind === 'moved')
    const seeded = s().placements.find((p) => p.itemId === 'init-welcome' && p.boardId === 'b-nova')!.laneId
    const ip = topLevelLanes(s().lanes, flow('b-nova', 'initiatives')).find((l) => l.stage === 'inProgress')!
    s().splitLane(ip.id, 'columns')
    const cells = childrenOf(s().lanes, ip.id)

    s().moveInitiative('init-welcome', 'b-nova', cells[1].id)
    expect(moved()).toHaveLength(1)
    expect(moved()[0]).toMatchObject({ fromLaneId: seeded, toLaneId: cells[1].id })
    expect(moved()[0].note).toBe('Committed → Column 2')

    // A rank within the same cell arranges; it does not move.
    s().moveInitiativeToIndex('init-welcome', 'b-nova', cells[1].id, 0)
    expect(moved()).toHaveLength(1)

    // And a move the model refuses is not a move to record.
    const done = topLevelLanes(s().lanes, flow('b-nova', 'initiatives')).find((l) => l.stage === 'done')!
    s().moveInitiative('init-welcome', 'b-nova', done.id)
    expect(moved()).toHaveLength(1)
  })

  it('a cards lane that holds a card cannot be removed — deletion never moves work', () => {
    s().selectBoard('b-atlas')
    const ns = laneByName('b-atlas', 'Not Started')
    s().splitLane(ns.id, 'rows')
    const [row1, row2] = childrenOf(s().lanes, ns.id)

    // Splitting moved the card into the first cell, and says so — a lane edit is recorded.
    const afterSplit = (s().items.find((i) => i.id === 'st-email')!.log ?? []).at(-1)!
    expect(afterSplit.kind).toBe('moved')
    expect(afterSplit.note).toBe('Committed → Row 1 · lane split')

    // The occupied cell is not offered: refused, untouched, no history entry invented for it.
    expect(s().removeLane(row1.id)).toBe(false)
    expect(s().lanes.some((l) => l.id === row1.id)).toBe(true)
    expect(s().placements.find((p) => p.itemId === 'st-email')!.laneId).toBe(row1.id)

    // The empty sibling goes, and the split is not folded over a card: Row 1 stays where it is.
    expect(s().removeLane(row2.id)).toBe(true)
    expect(childrenOf(s().lanes, ns.id).map((l) => l.id)).toEqual([row1.id])
    expect(s().placements.find((p) => p.itemId === 'st-email')!.laneId).toBe(row1.id)
  })

  it('the demo board carries a history the flow view can read', () => {
    // The view's scope: the cards this board carries in its cards workflow, filed-away ones
    // included — a board's throughput does not stop at the archive.
    const laneOf = new Map(s().placements.filter((p) => p.boardId === 'b-atlas').map((p) => [p.itemId, p.laneId]))
    const records = [...laneOf.keys()]
      .filter((id) => kindOfLane(s().lanes.find((l) => l.id === laneOf.get(id))!) === 'cards')
      .map((id) => s().items.find((i) => i.id === id)!)
      .map((i) => flowRecord(i, effectiveStage(s().lanes, laneOf.get(i.id)!)))
    const summary = flowSummary(records, Date.now())

    // Nine delivered (one this week, seven filed away, and one answered in the support queue),
    // five still moving.
    expect(records.length).toBe(14)
    expect(summary.delivered).toBe(9)
    expect(summary.inFlight).toBe(5)
    // Lead time starts at commitment, so the wait in Backlog is in neither clock; cycle time
    // starts at first entering In Progress, so it is shorter still — and the slowest card
    // remains the outlier the p85 names. One delivered card never entered In Progress.
    expect(summary.lead.p50).toBe(14)
    expect(summary.lead.p85).toBe(16)
    expect(summary.cycle.p50).toBe(8)
    expect(summary.cycle.p85).toBe(11)
    expect(summary.lead.n).toBe(9)
    expect(summary.cycle.n).toBe(8)

    // And the history is a real shape over weeks, not a flat line: the flow diagram is neither
    // empty at the start of its window nor unchanged from the first week to the last.
    // The demo's window, not the wall clock's: the data is anchored to the demo's today, so a
    // window measured from the real date falls off the end of its own history as the weeks pass.
    const buckets = weeklyBuckets(SEED_TODAY, 8)
    const flow = cumulativeFlow(records, buckets)
    expect(flow.every((c) => c.committed + c.inProgress + c.done > 0)).toBe(true)
    expect(flow[flow.length - 1].done).toBeGreaterThan(flow[0].done)
    expect(throughput(records, buckets).reduce((a, b) => a + b, 0)).toBe(9)
  })

  it('renaming or splitting a column later leaves the history in stages alone', () => {
    s().selectBoard('b-atlas')
    const dev = laneByName('b-atlas', 'Dev')
    const movedOf = (id: string) => (s().items.find((i) => i.id === id)!.log ?? []).filter((e) => e.kind === 'moved')
    const before = movedOf('st-signup-form')

    s().renameLane(dev.id, 'Development')
    s().splitLane(dev.id, 'rows')
    const after = movedOf('st-signup-form')

    // What was recorded stays recorded: the entry names the cell as it was, with its stage.
    expect(after.slice(0, before.length).map((e) => [e.note, e.toStage, e.boardId])).toEqual(
      before.map((e) => [e.note, e.toStage, e.boardId]),
    )
    // A split rehomes the card into a row, and the entry still records the *stage* it was in —
    // so the flow view reads the same journey through a board redesign.
    const split = after[after.length - 1]
    expect(split.toStage).toBe('inProgress')
    expect(split.note).toContain('lane split')
    const record = flowRecord(s().items.find((i) => i.id === 'st-signup-form')!, effectiveStage(s().lanes, dev.id))
    expect(record.moves.map((m) => m.to)).toEqual(['committed', 'inProgress', 'inProgress'])
  })

  it('a move entry written before stages were recorded still loads, and is not a move flow reads', () => {
    const migrated = migrateState({
      items: [
        {
          id: 'x',
          title: 'X',
          typeId: 't-story',
          createdAt: 1,
          log: [
            { id: 'l1', at: 2, kind: 'created' },
            { id: 'l2', at: 3, kind: 'moved', toLaneId: 'lane-1', note: 'Somewhere → Elsewhere' },
          ],
        },
      ],
    }) as { items: { log: unknown[] }[] }
    // The entry is left exactly as it was — additive fields, nothing to backfill.
    expect(migrated.items[0].log).toEqual([
      { id: 'l1', at: 2, kind: 'created' },
      { id: 'l2', at: 3, kind: 'moved', toLaneId: 'lane-1', note: 'Somewhere → Elsewhere' },
    ])
    // It is skipped rather than guessed at: the stage it landed in was never recorded.
    expect(flowRecord(migrated.items[0] as never, 'inProgress').moves).toEqual([])
  })

  it('filter presets belong to the board they were saved on', () => {
    s().selectBoard('b-atlas')
    s().setFilters({ priorities: ['urgent'] })
    s().saveFilter('Urgent here')
    s().selectBoard('b-nova')
    s().setFilters({ blocked: true })
    s().saveFilter('Blocked here')

    expect(s().savedFilters.map((p) => [p.name, p.boardId])).toEqual([
      ['Urgent here', 'b-atlas'],
      ['Blocked here', 'b-nova'],
    ])

    // Applying one adopts it whole; clearing afterwards leaves no residue.
    const atlas = s().savedFilters.find((p) => p.name === 'Urgent here')!
    s().applySavedFilter(atlas.id)
    expect(s().filters.priorities).toEqual(['urgent'])
    expect(s().filters.blocked).toBe(false)
    s().clearFilters()
    expect(hasActiveFilters(s().filters)).toBe(false)

    // A saved set never aliases the live filter state: toggling a box later cannot edit the past.
    s().selectBoard('b-atlas')
    s().setFilters({ priorities: ['low'] })
    expect(s().savedFilters.find((p) => p.id === atlas.id)!.filters.priorities).toEqual(['urgent'])

    s().removeSavedFilter(atlas.id)
    expect(s().savedFilters.map((p) => p.name)).toEqual(['Blocked here'])
  })

  it('a preset round-trips through persistence, and an old one stays available everywhere', () => {
    s().selectBoard('b-atlas')
    s().setFilters({ priorities: ['high'], unassigned: true })
    s().saveFilter('Unassigned high')

    const persisted = persistedSlice(s()) as { savedFilters: SavedFilter[] }
    const rehydrated = migrateState({ ...persisted }) as { savedFilters: SavedFilter[] }
    expect(rehydrated.savedFilters).toHaveLength(1)
    expect(rehydrated.savedFilters[0]).toMatchObject({ name: 'Unassigned high', boardId: 'b-atlas' })
    expect(rehydrated.savedFilters[0].filters).toMatchObject({ priorities: ['high'], unassigned: true })

    // A set saved before presets belonged to a board has no board, and nothing invents one:
    // it stays available everywhere rather than being claimed for a board after the fact.
    const old = { id: 'sf-old', name: 'Old', filters: NO_FILTERS }
    const migrated = migrateState({ savedFilters: [old] }) as { savedFilters: SavedFilter[] }
    expect(migrated.savedFilters[0]).toEqual(old)
    expect(migrated.savedFilters[0].boardId).toBeUndefined()
  })

  it('the seeded initiative is at risk, and the flags clear when the state behind them does', () => {
    const health = () => initiativeHealth('init-signup', graph())

    // Team Atlas' initiative: a blocked card below it, a card waiting on work that is not done
    // (both risks — someone else can see them), nothing moved below for twelve days, one committed
    // card nobody owns. An initiative has no estimate, so the size warning is not among them.
    const before = health()
    expect(before.level).toBe('atRisk')
    expect(before.flags.map((f) => f.flag)).toEqual(['blocked', 'waiting', 'stale', 'unowned'])
    expect(before.flags[0].label).toBe('1 blocked')
    expect(before.flags[1].why).toContain('wait on work that is not done')
    expect(before.flags[2].tone).toBe('watch')

    // Unblocking one card clears one flag and no more: each rule answers for itself.
    s().unblockItem('st-sso')
    expect(health().flags.map((f) => f.flag)).toEqual(['waiting', 'stale', 'unowned'])

    // Deliver the two cards that were waiting (the seed links the gateway to both): the
    // dependency risk goes with them. The staleness is still there — nothing *else* below has
    // moved, and the rule reads the newest arrival, not the loudest one.
    const done = laneByName('b-atlas', 'Done').id
    s().moveCard('st-email', 'b-atlas', done)
    s().moveCard('st-sso', 'b-atlas', done)
    expect(health().flags.map((f) => f.flag)).toEqual(['stale', 'unowned'])

    // Move the last card still sitting there, and the stale flag clears too.
    s().moveCard('st-signup-form', 'b-atlas', done)
    const after = health()
    expect(after.flags.map((f) => f.flag)).toEqual(['unowned'])
    expect(after.level).toBe('watch')

    // And an initiative with nothing under it has nothing to roll up — a state, not a finding, so
    // it raises no flag at all.
    expect(initiativeHealth('init-explore', graph()).flags).toEqual([])
  })

  it('the log is the item\'s own history: comments, and the changes that were decisions', () => {
    s().selectBoard('b-atlas')
    const log = (id: string) => s().items.find((i) => i.id === id)!.log ?? []
    const editedNotes = (id: string) => log(id).filter((e) => e.kind === 'edited').map((e) => e.note)

    // A comment: one entry, and only on the card it was left on.
    s().addLogNote('st-email', 'Waiting on **legal** before this can move.')
    expect(log('st-email').at(-1)).toMatchObject({ kind: 'noted', note: 'Waiting on **legal** before this can move.' })
    expect(log('df-signup')).toEqual([])

    // The decisions, each in its own words — and in the order they were made.
    s().setItemFields('st-email', { priority: 'urgent', targetEndDate: '2026-12-01' })
    expect(editedNotes('st-email')).toEqual(['priority: none → urgent', 'target end: none → 2026-12-01'])
    s().setItemFields('st-email', { assignees: ['u-mb'] })
    expect(editedNotes('st-email').at(-1)).toBe('assignees: nobody → Maya Blake')
    // A retype is named by what the types are called…
    s().setItemFields('st-email', { typeId: 't-bug' })
    expect(editedNotes('st-email').at(-1)).toBe('type: User Story → Bug')
    // …and a retype the model refuses changed nothing, so it says nothing.
    s().setItemFields('init-signup', { typeId: 't-story' })
    expect(log('init-signup')).toEqual([])

    // Free text is logged once, when the field is left — never a letter at a time.
    s().setItemFields('st-email', { title: 'Email verificatio' })
    s().setItemFields('st-email', { title: 'Email verification done right' })
    expect(editedNotes('st-email').at(-1)).toBe('type: User Story → Bug')
    s().logTextEdit('st-email', 'title', 'Email verification')
    expect(editedNotes('st-email').at(-1)).toBe('title: "Email verification" → "Email verification done right"')
    // Leaving the field without changing anything says nothing.
    const count = log('st-email').length
    s().logTextEdit('st-email', 'title', 'Email verification done right')
    s().logTextEdit('st-email', 'description', '')
    expect(log('st-email').length).toBe(count)

    // A dependency is in the dependent's history, both ways; the other end keeps its own story.
    s().addDependency('st-sso', 'st-email')
    expect(log('st-email').at(-1)).toMatchObject({ kind: 'linked' })
    expect(log('st-email').at(-1)!.note).toBe('waits on SSO buttons')
    s().removeDependency('st-sso', 'st-email')
    expect(log('st-email').at(-1)).toMatchObject({ kind: 'unlinked', note: 'no longer waits on SSO buttons' })
    expect(log('st-sso').map((e) => e.kind)).not.toContain('linked')
    expect(s().links.some((l) => l.from === 'st-sso' && l.to === 'st-email')).toBe(false)
  })

  it('stamps last updated on creation and on every card change', () => {
    const now = vi.spyOn(Date, 'now')
    try {
      const committed = laneByName('b-atlas', 'Not Started')
      now.mockReturnValue(1_700_000_000_000)
      s().addCard({ boardId: 'b-atlas', typeId: 't-story', laneId: committed.id, title: 'Updated clock' })
      const made = s().items.find((i) => i.title === 'Updated clock')!
      expect(made.updatedAt).toBe(1_700_000_000_000)

      const updatedAt = (id = made.id) => s().items.find((i) => i.id === id)?.updatedAt
      now.mockReturnValue(1_700_000_100_000)
      s().setItemFields(made.id, { priority: 'high' })
      expect(updatedAt()).toBe(1_700_000_100_000)

      now.mockReturnValue(1_700_000_200_000)
      s().moveCard(made.id, 'b-atlas', laneByName('b-atlas', 'Dev').id)
      expect(updatedAt()).toBe(1_700_000_200_000)

      now.mockReturnValue(1_700_000_300_000)
      s().addChecklistItem(made.id, 'First step')
      expect(updatedAt()).toBe(1_700_000_300_000)

      now.mockReturnValue(1_700_000_400_000)
      s().addLogNote(made.id, 'A note')
      expect(updatedAt()).toBe(1_700_000_400_000)
    } finally {
      now.mockRestore()
    }
  })

  it('the load-test board is built on request, and rebuilt rather than doubled', async () => {
    await s().addStressBoard(120)
    const stressLanes = () => s().lanes.filter((l) => l.boardId === STRESS_BOARD_ID)
    expect(s().boards.filter((b) => b.id === STRESS_BOARD_ID)).toHaveLength(1)
    expect(s().boardId).toBe(STRESS_BOARD_ID)
    expect(s().items.filter((i) => i.id.startsWith(`${STRESS_PREFIX}card-`))).toHaveLength(120)
    expect(stressLanes().length).toBeGreaterThan(20) // typed columns, cells and containers
    // It opens as the board itself, with nothing in front of it.
    expect(s().selectedItemId).toBe(null)
    expect(s().filters).toEqual(NO_FILTERS)
    expect([s().showDashboard, s().showTimeline, s().showMetrics, s().showBoards]).toEqual([false, false, false, false])

    // Asking for a different size replaces it — one board, and the old cards are gone.
    await s().addStressBoard(40)
    expect(s().boards.filter((b) => b.id === STRESS_BOARD_ID)).toHaveLength(1)
    expect(s().items.filter((i) => i.id.startsWith(`${STRESS_PREFIX}card-`))).toHaveLength(40)
    expect(s().placements.filter((p) => p.boardId === STRESS_BOARD_ID)).toHaveLength(40 + 9) // cards and initiatives
    expect(s().items.filter((i) => i.id.startsWith(`${STRESS_PREFIX}card-`) && s().placements.every((p) => p.itemId !== i.id))).toEqual([])

    // And a real board is untouched: its cards, its people, its links.
    expect(s().boards.some((b) => b.id === 'b-atlas')).toBe(true)
    expect(s().items.find((i) => i.id === 'st-signup-form')?.title).toBe('Build signup form')
    expect(s().users.some((u) => u.id === 'u-mb')).toBe(true)
    expect(s().links.some((l) => l.from === 'init-gateway')).toBe(true)
    // The people the load test references come with it, and only once.
    expect(s().users.filter((u) => u.id.startsWith(STRESS_PREFIX))).toHaveLength(8)
    expect(new Set(s().users.map((u) => u.id)).size).toBe(s().users.length)

    // Reset takes it with everything else — it was never part of the demo.
    s().resetDemo()
    expect(s().boards.some((b) => b.id === STRESS_BOARD_ID)).toBe(false)
    expect(s().items.some((i) => i.id.startsWith(STRESS_PREFIX))).toBe(false)
    expect(s().users.some((u) => u.id.startsWith(STRESS_PREFIX))).toBe(false)
  })

  it('the board is the surface only when no view sits over it', () => {
    const base = { showDashboard: false, showTimeline: false, showPlanning: false, showWorkMap: false, showArchive: false, showBoards: false, showToday: false, showFiles: false, showMetrics: false, showSearch: false, showAdmin: false }
    expect(isBoardSurface(base)).toBe(true)
    // Every view counts, including the ones added later — a flag this list forgets would put the
    // board's own controls in front of a view that reports on work.
    for (const flag of Object.keys(base) as (keyof typeof base)[]) {
      expect(isBoardSurface({ ...base, [flag]: true }), flag).toBe(false)
    }
  })

  it('My work is a drawer, not a view: it stays open across the board’s views', () => {
    s().setMyWork(true)
    expect(s().showMyWork).toBe(true)
    // Navigating does not take it away — the point of the drawer is that the board stays in front.
    s().setView('timeline')
    expect(s().showMyWork).toBe(true)
    s().setView('boards')
    expect(s().showMyWork).toBe(true)
    s().setMyWork(false)
    expect(s().showMyWork).toBe(false)
  })

  it('My work is a secondary sidebar: cards, filters and activity open beside it', () => {
    s().setMyWork(true)
    s().openItem('st-email')
    // The card opens in the standard drawer; My work remains the second sidebar.
    expect(s().showMyWork).toBe(true)
    expect(s().selectedItemId).toBe('st-email')

    // Filters replace the card in the standard drawer, not My work.
    s().toggleFilters()
    expect(s().showMyWork).toBe(true)
    expect(s().showFilters).toBe(true)
    expect(s().selectedItemId).toBe(null)

    // Activity does the same.
    s().toggleBoardActivity()
    expect(s().showMyWork).toBe(true)
    expect(s().showBoardActivity).toBe(true)
    expect(s().showFilters).toBe(false)

    // Opening My work again leaves the standard drawer alone — it is already open here.
    s().setMyWork(false)
    expect(s().showBoardActivity).toBe(true)
  })

  it('a mention points the open drawer at its comment, and another card ends that focus', () => {
    s().openItem('st-email')
    s().setPanelTab('comments')
    s().focusComment('entry-1')
    expect(s().panelTab).toBe('comments')
    expect(s().commentFocusId).toBe('entry-1')

    // Opening another card is a new reading; the old comment is not its focus.
    s().openItem('st-sso')
    expect(s().commentFocusId).toBe(null)
  })

  it('every view has one name, and the name is the view: the URL round trip', () => {
    // The URL says which view the app is in, and `setView` is the door it comes through. A name
    // that mapped to the wrong flag — or a view with no name — would make a link land somewhere
    // else, so the two directions are checked against each other rather than each on its own.
    const names: ViewName[] = ['board', 'dashboard', 'timeline', 'planning', 'flow', 'workmap', 'archive', 'search', 'boards', 'today', 'files', 'admin']
    for (const name of names) {
      // Flow only opens on a team board; the loop visits the board it needs.
      if (name === 'flow' || name === 'planning' || name === 'workmap') s().selectBoard('b-atlas')
      s().setView(name)
      expect(viewOf(s()), name).toBe(name)
      // And exactly one view at a time: two flags set would make `viewOf`'s precedence — and so
      // the URL — disagree with what is on screen.
      const flags = [s().showDashboard, s().showTimeline, s().showPlanning, s().showMetrics, s().showWorkMap, s().showArchive, s().showSearch, s().showBoards, s().showToday, s().showFiles, s().showAdmin]
      expect(flags.filter(Boolean), name).toHaveLength(name === 'board' ? 0 : 1)
    }
    // The workspace is organisation-level: a board's side panel has no place in it.
    s().setView('boards')
    expect(s().showFilters).toBe(false)
    expect(s().selectedItemId).toBe(null)
    // …and the board's own flow is what an unknown name falls back to.
    s().setView('boards')
    s().setView('board')
    expect(isBoardSurface(s())).toBe(true)
  })

  it('the board search is a view with words, and opening a card does not end it', () => {
    s().openBoardSearch('signup')
    expect(s().showSearch).toBe(true)
    expect(s().boardSearch).toBe('signup')
    expect(isBoardSurface(s())).toBe(false)

    // A result opens the card over the search; the set stays where it was.
    s().openItem('st-signup-rebuild')
    expect(s().showSearch).toBe(true)
    expect(s().selectedItemId).toBe('st-signup-rebuild')

    // The Board tab is the way out, and navigating away clears the Search query.
    s().setView('board')
    expect(s().showSearch).toBe(false)
    expect(s().boardSearch).toBe('')
  })

  it('clears active filters and the Search query when navigating board views', () => {
    s().selectBoard('b-atlas')
    s().setFilters({ blocked: true, text: 'onboarding' })
    s().setView('search')
    expect(viewOf(s())).toBe('search')
    expect(s().filters).toEqual(NO_FILTERS)
    expect(s().boardSearch).toBe('')

    s().setFilters({ priorities: ['urgent'] })
    s().setBoardSearch('gateway')
    s().setView('dashboard')
    expect(s().filters).toEqual(NO_FILTERS)
    expect(s().boardSearch).toBe('')
    s().setView('board')
    expect(s().filters).toEqual(NO_FILTERS)
    expect(s().boardSearch).toBe('')

    // A filter set on the current section stays while that section remains current.
    s().setFilters({ blocked: true })
    s().setView('board')
    expect(s().filters.blocked).toBe(true)
    s().setView('timeline')
    expect(s().filters).toEqual(NO_FILTERS)

    // The global finder bridge opens Search with its words and no carried card filters.
    s().setFilters({ overdue: true })
    s().openBoardSearch('signup')
    expect(s().boardSearch).toBe('signup')
    expect(s().filters).toEqual(NO_FILTERS)

    // Switching boards also opens the next board with clean filters.
    s().setFilters({ blocked: true })
    s().selectBoard('b-nova')
    expect(s().filters).toEqual(NO_FILTERS)
    expect(s().boardSearch).toBe('')
  })

  it('a team board and a program board offer Flow, and a portfolio refuses a Flow link', () => {
    // A team board has cards flows, and a program compares the workflows it links.
    for (const boardId of ['b-atlas', 'b-lob']) {
      s().selectBoard(boardId)
      s().setMetrics(true)
      expect(s().showMetrics, boardId).toBe(true)
      expect(viewOf(s()), boardId).toBe('flow')
    }

    // A portfolio is read through its strategy map: no Flow, even when a link asks for it.
    s().selectBoard('b-strategy')
    // A board change leaves the report anyway, like every other view over a board.
    expect(s().showMetrics).toBe(false)
    s().setMetrics(true)
    expect(s().showMetrics).toBe(false)
    s().setView('flow')
    expect(s().showMetrics).toBe(false)
    expect(viewOf(s())).toBe('board')
  })

  it('Work map reads a team or programme board and is refused on a portfolio', () => {
    s().selectBoard('b-atlas')
    s().setWorkMap(true)
    expect(s().showWorkMap).toBe(true)
    expect(viewOf(s())).toBe('workmap')
    expect(isBoardSurface(s())).toBe(false)

    // A programme owns initiatives, so its Work map reads how teams connect to them.
    s().selectBoard('b-lob')
    s().setWorkMap(true)
    expect(s().showWorkMap).toBe(true)
    expect(viewOf(s())).toBe('workmap')
    s().setView('workmap')
    expect(viewOf(s())).toBe('workmap')

    // A portfolio reads outcomes through its strategy map: no Work map, even from a link.
    s().selectBoard('b-strategy')
    expect(s().showWorkMap).toBe(false)
    s().setWorkMap(true)
    expect(s().showWorkMap).toBe(false)
    s().setView('workmap')
    expect(viewOf(s())).toBe('board')
  })

  it('Planning reads a team or programme board’s initiatives, and is refused on a portfolio', () => {
    s().selectBoard('b-atlas')
    s().setPlanning(true)
    expect(s().showPlanning).toBe(true)
    expect(viewOf(s())).toBe('planning')

    // A programme owns initiatives, so it plans them; a portfolio reads outcomes that live elsewhere.
    s().selectBoard('b-delivery')
    expect(s().showPlanning).toBe(false)
    s().setPlanning(true)
    expect(s().showPlanning).toBe(true)
    s().setView('planning')
    expect(viewOf(s())).toBe('planning')

    s().selectBoard('b-strategy')
    s().setPlanning(true)
    expect(s().showPlanning).toBe(false)
    s().setView('planning')
    expect(s().showPlanning).toBe(false)
    expect(viewOf(s())).toBe('board')
  })

  it('an initiative with nothing below it is its own leaf: it can be committed before it is broken down', () => {
    s().selectBoard('b-portfolio')
    const section = (stage: Stage) => topLevelLanes(s().lanes, flow('b-portfolio', 'initiatives')).find((l) => l.stage === stage)!
    const laneOf = (id: string, boardId = 'b-portfolio') => s().placements.find((p) => p.itemId === id && p.boardId === boardId)!.laneId
    // The fixture's unplanned initiative: no descendants at all.
    expect(descendants('init-explore', graph())).toEqual([])
    expect(laneOf('init-explore')).toBe(section('committed').id)

    // It moves between sections, and back — the section is the only fact there is.
    s().moveInitiative('init-explore', 'b-portfolio', section('inProgress').id)
    expect(laneOf('init-explore')).toBe(section('inProgress').id)
    s().moveInitiativeToIndex('init-explore', 'b-portfolio', section('committed').id, 0)
    expect(laneOf('init-explore')).toBe(section('committed').id)
    // And it records where it went, like any other move.
    expect((s().items.find((i) => i.id === 'init-explore')!.log ?? []).at(-1)).toMatchObject({ kind: 'moved', toStage: 'committed' })

    // An initiative with work below still may not cross a section: the derivation governs.
    expect(descendants('init-signup', graph()).length).toBeGreaterThan(0)
    s().selectBoard('b-atlas')
    const before = laneOf('init-signup', 'b-atlas')
    const atlasSection = (stage: Stage) => topLevelLanes(s().lanes, flow('b-atlas', 'initiatives')).find((l) => l.stage === stage)!
    s().moveInitiative('init-signup', 'b-atlas', atlasSection('done').id)
    expect(laneOf('init-signup', 'b-atlas')).toBe(before)
    // …but it may still be rearranged within its own section.
    s().moveInitiative('init-signup', 'b-atlas', atlasSection('inProgress').id)
    expect(laneOf('init-signup', 'b-atlas')).toBe(atlasSection('inProgress').id)
  })

  it('renames old initiative kinds to categories in migrations', () => {
    const old = {
      boards: [{ id: 'b-1', name: 'One', band: 'team', initiativeTypes: [{ id: 'k', name: 'Bet', color: '#0ea5e9' }] }],
      boardTemplates: [{ id: 't-1', name: 'T', band: 'team', flows: [], lanes: [], initiativeTypes: [{ id: 'k', name: 'Bet', color: '#0ea5e9' }] }],
      items: [{ id: 'i-1', title: 'Thing', typeId: 't-initiative', createdAt: 0, initiativeTypeId: 'k' }],
      timelineFilters: { ...EMPTY_TIMELINE_FILTERS, categoryId: undefined, kindId: 'k' },
      planningKindId: 'k',
    }
    const migrated = migrateState(old) as unknown as {
      boards: Array<Record<string, unknown>>
      boardTemplates: Array<Record<string, unknown>>
      items: Array<Record<string, unknown>>
      timelineFilters: Record<string, unknown>
      planningCategoryId: string
    }
    expect(migrated.boards[0].initiativeTypes).toBeUndefined()
    expect((migrated.boards[0].initiativeCategories as Array<{ name: string }>)[0].name).toBe('Bet')
    expect((migrated.boardTemplates[0].initiativeCategories as Array<{ name: string }>)[0].name).toBe('Bet')
    expect(migrated.items[0].initiativeCategoryId).toBe('k')
    expect(migrated.items[0].initiativeTypeId).toBeUndefined()
    expect(migrated.timelineFilters.kindId).toBeUndefined()
    expect(migrated.timelineFilters.categoryId).toBe('k')
    expect(migrated.planningCategoryId).toBe('k')
  })

  it('initiative categories belong to a board, and None is the absence of one', () => {
    s().selectBoard('b-atlas')
    const categories = () => s().boards.find((b) => b.id === 'b-atlas')!.initiativeCategories ?? []

    expect(categories()).toEqual([])
    expect(boardInitiativeCategories(s().boards.find((b) => b.id === 'b-atlas'))).toEqual([])

    s().addInitiativeCategory('b-atlas', '  Bet  ', '#0ea5e9', 'rocket')
    expect(categories()[0]).toMatchObject({ name: 'Bet', color: '#0ea5e9', icon: 'rocket' })
    s().addInitiativeCategory('b-atlas', 'Programme', '#8b5cf6')
    expect(categories().map((c) => c.name)).toEqual(['Bet', 'Programme'])
    s().addInitiativeCategory('b-atlas', 'none', '#000000')
    expect(categories()).toHaveLength(2)
    const bet = categories()[0]

    s().setInitiativeCategory('init-signup', bet.id)
    expect(s().items.find((i) => i.id === 'init-signup')!.initiativeCategoryId).toBe(bet.id)
    expect(s().items.find((i) => i.id === 'init-signup')!.typeId).toBe('t-initiative')
    s().setInitiativeCategory('st-email', bet.id)
    expect(s().items.find((i) => i.id === 'st-email')!.initiativeCategoryId).toBeUndefined()
    s().addInitiativeCategory('b-nova', 'Nova-only', '#22c55e')
    const novaCategory = s().boards.find((b) => b.id === 'b-nova')!.initiativeCategories![0].id
    s().setInitiativeCategory('init-signup', novaCategory)
    expect(initiativeCategoryById(s().boards, s().items.find((i) => i.id === 'init-signup')!.initiativeCategoryId)?.name).toBe('Nova-only')
    s().setInitiativeCategory('init-signup', bet.id)

    s().setInitiativeCategory('init-signup', 'category-that-does-not-exist')
    expect(s().items.find((i) => i.id === 'init-signup')!.initiativeCategoryId).toBe(bet.id)
    s().setInitiativeCategory('init-signup', undefined)
    expect(s().items.find((i) => i.id === 'init-signup')!.initiativeCategoryId).toBeUndefined()

    s().setInitiativeCategory('init-signup', bet.id)
    s().updateInitiativeCategory('b-atlas', bet.id, { name: 'Bet on growth', color: '#f43f5e' })
    expect(initiativeCategoryById(s().boards, s().items.find((i) => i.id === 'init-signup')!.initiativeCategoryId)?.name).toBe('Bet on growth')
    s().updateInitiativeCategory('b-atlas', bet.id, { name: 'None' })
    expect(initiativeCategoryById(s().boards, bet.id)?.name).toBe('Bet on growth')

    expect(initiativesCarryingCategory(s().items, bet.id)).toBe(1)
    s().removeInitiativeCategory('b-atlas', bet.id)
    expect(categories().map((c) => c.name)).toEqual(['Bet on growth', 'Programme'])
    s().setInitiativeCategory('init-signup', undefined)
    s().removeInitiativeCategory('b-atlas', bet.id)
    expect(categories().map((c) => c.name)).toEqual(['Programme'])
  })

  it('a category set on a selection lands on the initiatives in it and nowhere else', () => {
    s().selectBoard('b-atlas')
    s().addInitiativeCategory('b-atlas', 'Bet', '#0ea5e9')
    const bet = s().boards.find((b) => b.id === 'b-atlas')!.initiativeCategories![0]
    const categoryOf = (id: string) => s().items.find((i) => i.id === id)!.initiativeCategoryId
    s().setItemsCategory(['init-signup', 'st-email'], bet.id)
    expect(categoryOf('init-signup')).toBe(bet.id)
    expect(categoryOf('st-email')).toBeUndefined()
    s().setItemsCategory(['init-signup'], undefined)
    expect(categoryOf('init-signup')).toBeUndefined()
    s().setItemsCategory(['init-signup'], 'category-that-does-not-exist')
    expect(categoryOf('init-signup')).toBeUndefined()
  })

  it('a category belongs to a board: copied with it, and carried into a board made from a template', () => {
    s().selectBoard('b-atlas')
    s().addInitiativeCategory('b-atlas', 'Bet', '#0ea5e9')
    const categoryId = s().boards.find((b) => b.id === 'b-atlas')!.initiativeCategories![0].id

    s().duplicateBoard('b-atlas', 'Atlas two')
    const copy = s().boards.find((b) => b.name === 'Atlas two')!
    expect(copy.initiativeCategories!.map((c) => c.name)).toEqual(['Bet'])
    expect(copy.initiativeCategories![0].id).not.toBe(categoryId)
    s().updateInitiativeCategory(copy.id, copy.initiativeCategories![0].id, { name: 'Bet (copy)' })
    expect(s().boards.find((b) => b.id === 'b-atlas')!.initiativeCategories![0].name).toBe('Bet')

    s().saveBoardAsTemplate('b-atlas', 'Atlas flow')
    const template = s().boardTemplates.find((t) => t.name === 'Atlas flow')!
    expect(template.initiativeCategories?.map((c) => c.name)).toEqual(['Bet'])
    s().addBoard('Atlas from template', undefined, false, template.id)
    const made = s().boards.find((b) => b.name === 'Atlas from template')!
    expect(made.initiativeCategories?.map((c) => c.name)).toEqual(['Bet'])
    expect(made.initiativeCategories![0].id).not.toBe(template.initiativeCategories![0].id)
    expect(made.initiativeCategories![0].id).not.toBe(categoryId)
  })

  it('a category changes nothing else: the same rollup, WIP, health and flow either way', () => {
    const snapshot = () => {
      const g = graph()
      return JSON.stringify({
        rollup: rollupOf('init-signup', g),
        lane: laneCardCount(s().lanes, s().placements, laneByName('b-atlas', 'Not Started').id),
        health: initiativeHealth('init-signup', g),
        deps: openDependenciesOf('st-email', g).map((d) => d.state),
        flow: flowSummary([flowRecord(s().items.find((i) => i.id === 'st-signup-form')!, 'inProgress')], Date.now()),
      })
    }
    s().selectBoard('b-atlas')
    const before = snapshot()
    s().addInitiativeCategory('b-atlas', 'Bet', '#0ea5e9')
    s().setInitiativeCategory('init-signup', s().boards.find((b) => b.id === 'b-atlas')!.initiativeCategories![0].id)
    expect(snapshot()).toBe(before)
  })

  it('tags are the board’s own labels, a set on any item, and none of them is None', () => {
    s().selectBoard('b-atlas')
    const tags = () => s().boards.find((b) => b.id === 'b-atlas')!.tags ?? []
    const item = (id: string) => s().items.find((i) => i.id === id)!

    expect(tags()).toEqual([])
    s().addTag('b-atlas', '  security  ', '#f43f5e', 'shield')
    s().addTag('b-atlas', 'customer-facing', '#0ea5e9')
    expect(tags().map((t) => t.name)).toEqual(['security', 'customer-facing']) // trimmed on the way in
    expect(tags()[0].icon).toBe('shield')
    expect(tags()[1].icon).toBeUndefined()
    const [security, customer] = tags()

    // A set on a card and on an initiative alike — and never twice.
    s().toggleItemTag('b-atlas', 'st-email', security.id)
    s().toggleItemTag('b-atlas', 'st-email', customer.id)
    s().toggleItemTag('b-atlas', 'init-signup', security.id)
    expect(item('st-email').tagIds).toEqual([security.id, customer.id])
    expect(item('init-signup').tagIds).toEqual([security.id])
    s().toggleItemTag('b-atlas', 'st-email', security.id) // the same one again takes it off
    expect(item('st-email').tagIds).toEqual([customer.id])

    // A tag from another board cannot be applied — the picker offers this board's, and so does
    // the model.
    s().addTag('b-nova', 'nova-only', '#22c55e')
    const novaTag = s().boards.find((b) => b.id === 'b-nova')!.tags![0].id
    s().toggleItemTag('b-atlas', 'st-email', novaTag)
    expect(item('st-email').tagIds).toEqual([customer.id])

    // Renaming and recolouring show everywhere at once: nothing is copied onto the item.
    s().updateTag('b-atlas', customer.id, { name: 'customer facing', color: '#8b5cf6' })
    expect(tagsOf(s().boards, item('st-email')).map((t) => t.name)).toEqual(['customer facing'])

    // The icon is part of the same label: set it, and clear it back to nothing.
    s().updateTag('b-atlas', customer.id, { icon: 'star' })
    expect(tagsOf(s().boards, item('st-email'))[0].icon).toBe('star')
    s().updateTag('b-atlas', customer.id, { icon: undefined })
    expect(tagsOf(s().boards, item('st-email'))[0].icon).toBeUndefined()

    // Removing a tag in use takes it off every card that wears it, definition and all — the
    // settings panel warns with the count first; the store does the whole act at once.
    expect(itemsCarryingTag(s().items, customer.id)).toBe(1)
    s().removeTag('b-atlas', customer.id)
    expect(tags().map((t) => t.name)).toEqual(['security'])
    expect(item('st-email').tagIds).toEqual([])

    // A tag id nothing defines renders as nothing, never as an id — the defensive half of the
    // rule, reachable through the panel's generic field setter.
    s().setItemFields('st-email', { tagIds: ['gone'] })
    expect(tagsOf(s().boards, item('st-email'))).toEqual([])
  })

  it('a checklist entry can be given a person and a day, and ticking it stamps the time', () => {
    s().selectBoard('b-atlas')
    s().addChecklistEntry('st-email', 'Chase the supplier')
    const entry = () => s().items.find((i) => i.id === 'st-email')!.checklist!.at(-1)!
    const before = Date.now()
    s().setChecklistEntryAssignee('st-email', entry().id, 'u-ada')
    s().setChecklistEntryDue('st-email', entry().id, '2026-12-20')
    expect(entry()).toMatchObject({ assigneeId: 'u-ada', dueDate: '2026-12-20', done: false })
    s().toggleChecklistEntry('st-email', entry().id)
    expect(entry().done).toBe(true)
    expect(entry().doneAt).toBeGreaterThanOrEqual(before)
    s().toggleChecklistEntry('st-email', entry().id)
    expect(entry().done).toBe(false)
    expect(entry().doneAt).toBeUndefined()
  })

  it('a tag typed from an item is defined on the board and applied in one gesture', () => {
    s().selectBoard('b-atlas')
    const board = () => s().boards.find((b) => b.id === 'b-atlas')!
    const item = (id: string) => s().items.find((i) => i.id === id)!

    expect(board().tags ?? []).toEqual([])
    // `addTag` hands back the id, so the caller can use the tag it has just defined: two facts in
    // the model, one gesture in the panel.
    const id = s().addTag('b-atlas', 'compliance', '#0ea5e9')
    expect(id).toBeTruthy()
    expect(board().tags!.map((t) => t.name)).toEqual(['compliance'])
    s().toggleItemTag('b-atlas', 'st-email', id!)
    expect(item('st-email').tagIds).toEqual([id])

    // An ordinary tag from then on: managed in board settings — and, once deleted there
    // (the panel warns first), off the item it was on as well as out of the list.
    s().updateTag('b-atlas', id!, { name: 'compliance & audit' })
    expect(tagsOf(s().boards, item('st-email')).map((t) => t.name)).toEqual(['compliance & audit'])
    expect(itemsCarryingTag(s().items, id!)).toBe(1)
    s().removeTag('b-atlas', id!)
    expect(board().tags!.map((t) => t.name)).toEqual([])
    expect(item('st-email').tagIds).toEqual([])

    // A blank name is nothing to create.
    expect(s().addTag('b-atlas', '   ', '#0ea5e9')).toBeUndefined()
  })

  it('tags change nothing else: the same rollup, WIP, health and flow either way', () => {
    const snapshot = () => {
      const g = graph()
      return JSON.stringify({
        rollup: rollupOf('init-signup', g),
        lane: laneCardCount(s().lanes, s().placements, laneByName('b-atlas', 'Not Started').id),
        health: initiativeHealth('init-signup', g),
        deps: openDependenciesOf('st-email', g).map((d) => d.state),
      })
    }
    s().selectBoard('b-atlas')
    const before = snapshot()
    s().addTag('b-atlas', 'security', '#f43f5e')
    s().toggleItemTag('b-atlas', 'st-email', s().boards.find((b) => b.id === 'b-atlas')!.tags![0].id)
    s().toggleItemTag('b-atlas', 'init-signup', s().boards.find((b) => b.id === 'b-atlas')!.tags![0].id)
    expect(snapshot()).toBe(before)
  })

  it('the Tag filter is a union within the category, and view state like the rest', () => {
    s().selectBoard('b-atlas')
    s().addTag('b-atlas', 'security', '#f43f5e')
    s().addTag('b-atlas', 'customer-facing', '#0ea5e9')
    const [security, customer] = s().boards.find((b) => b.id === 'b-atlas')!.tags!
    s().toggleItemTag('b-atlas', 'st-email', security.id)
    s().toggleItemTag('b-atlas', 'st-sso', customer.id)

    const matches = (id: string) => {
      const placement = s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')!
      return matchesFilters(
        s().items.find((i) => i.id === id)!,
        s().filters,
        statusOf(id, graph()).resolved,
        Date.now(),
        ageDays(placement),
      )
    }
    s().setFilters({ tagIds: [security.id] })
    expect(matches('st-email')).toBe(true)
    expect(matches('st-sso')).toBe(false)
    expect(matches('df-signup')).toBe(false)
    // Several are a union, like every other category, and they count as one filter.
    s().setFilters({ tagIds: [security.id, customer.id] })
    expect(matches('st-email')).toBe(true)
    expect(matches('st-sso')).toBe(true)
    expect(activeFilterCount(s().filters)).toBe(1)
    // A saved set copies the array, so editing afterwards cannot rewrite the past.
    s().saveFilter('Tagged')
    const saved = s().savedFilters.at(-1)!
    s().setFilters({ tagIds: [] })
    expect(saved.filters.tagIds).toEqual([security.id, customer.id])
    // Narrowing what you see never moves a lane's count.
    const before = laneCardCount(s().lanes, s().placements, laneByName('b-atlas', 'Not Started').id)
    s().setFilters({ tagIds: [customer.id] })
    expect(laneCardCount(s().lanes, s().placements, laneByName('b-atlas', 'Not Started').id)).toBe(before)
    s().clearFilters()
  })

  it('a filter narrows what you see, never the load a column carries', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    const before = laneCardCount(s().lanes, s().placements, ns.id)
    const placementsBefore = JSON.stringify(s().placements)

    // The most restrictive filter there is: nothing on this board qualifies.
    s().setFilters({ priorities: ['urgent'], minAgeDays: 365, assigneeIds: ['nobody'] })

    // Counts read the column, not the view — the rule the filter panel must not break.
    expect(laneCardCount(s().lanes, s().placements, ns.id)).toBe(before)
    expect(JSON.stringify(s().placements)).toBe(placementsBefore)
    expect(s().filters.minAgeDays).toBe(365)

    s().clearFilters()
    expect(laneCardCount(s().lanes, s().placements, ns.id)).toBe(before)
  })

  it('priority is set and cleared, singly and in bulk, and moves nothing else', () => {
    const item = (id: string) => s().items.find((i) => i.id === id)!
    const ns = laneByName('b-atlas', 'Not Started')
    const before = {
      status: statusOf('st-sso', graph()),
      rollup: rollupOf('st-sso', graph()).percent,
      wip: laneCardCount(s().lanes, s().placements, ns.id),
    }

    s().setItemFields('st-sso', { priority: 'urgent' })
    expect(item('st-sso').priority).toBe('urgent')

    // The bulk path the card menu uses: one call per selected card.
    s().setItemFields('st-email', { priority: 'low' })
    expect(item('st-email').priority).toBe('low')

    // Cleared, not set to a sentinel.
    s().setItemFields('st-sso', { priority: undefined })
    expect(item('st-sso').priority).toBeUndefined()

    // Priority is a judgement, not a derivation — so nothing downstream moves.
    expect(statusOf('st-sso', graph())).toEqual(before.status)
    expect(rollupOf('st-sso', graph()).percent).toBe(before.rollup)
    expect(laneCardCount(s().lanes, s().placements, ns.id)).toBe(before.wip)

    // Round-trips through the persisted slice.
    s().setItemFields('st-sso', { priority: 'high' })
    expect(persistedSlice(s()).items?.find((i) => i.id === 'st-sso')?.priority).toBe('high')

    // And an item that predates the field rehydrates cleanly.
    const migrated = migrateState({ items: [{ id: 'x', title: 't', typeId: 't-story', createdAt: 0 }] }) as {
      items: { priority?: string }[]
    }
    expect(migrated.items[0].priority).toBeUndefined()
  })

  it('an initiative is never retyped, and nothing becomes an initiative', () => {
    const typeOf = (id: string) => s().items.find((i) => i.id === id)?.typeId

    // An initiative cannot become a card type — by bulk or through the panel.
    s().setItemsType(['init-signup'], 't-bug')
    expect(typeOf('init-signup')).toBe('t-initiative')
    s().setItemFields('init-signup', { typeId: 't-story' })
    expect(typeOf('init-signup')).toBe('t-initiative')

    // And a card cannot become one.
    s().setItemsType(['st-sso'], 't-initiative')
    expect(typeOf('st-sso')).toBe('t-story')
    s().setItemFields('st-sso', { typeId: 't-initiative' })
    expect(typeOf('st-sso')).toBe('t-story')

    // A card's type still changes normally…
    s().setItemFields('st-sso', { typeId: 't-bug' })
    expect(typeOf('st-sso')).toBe('t-bug')

    // …a mixed selection retypes the cards and leaves the initiative alone…
    s().setItemsType(['st-sso', 'init-signup'], 't-task')
    expect(typeOf('st-sso')).toBe('t-task')
    expect(typeOf('init-signup')).toBe('t-initiative')

    // …and the rest of a patch still applies to an initiative.
    s().setItemFields('init-signup', { typeId: 't-bug', title: 'Renamed' })
    expect(s().items.find((i) => i.id === 'init-signup')?.title).toBe('Renamed')
    expect(typeOf('init-signup')).toBe('t-initiative')
  })

  it('bulk delete and archive act on the whole selection', () => {
    s().toggleMultiSelect('st-email')
    s().toggleMultiSelect('st-sso')
    s().deleteItems(['st-email', 'st-sso'])
    expect(s().items.some((i) => i.id === 'st-email')).toBe(false)
    expect(s().items.some((i) => i.id === 'st-sso')).toBe(false)
    expect(s().multiSelect).toEqual([])
    expect(s().links.some((l) => l.from === 'st-email' || l.to === 'st-email')).toBe(false)

    s().toggleMultiSelect('st-signup-form')
    s().archiveItems(['st-signup-form'])
    expect(s().items.find((i) => i.id === 'st-signup-form')?.archived).toBe(true)
    expect(s().multiSelect).toEqual([])
  })

  it('confirm requests are held in view state until resolved', () => {
    let confirmed = false
    s().askConfirm({ title: 'Delete?', confirmLabel: 'Delete', danger: true, onConfirm: () => { confirmed = true } })
    expect(s().confirm?.title).toBe('Delete?')
    s().confirm!.onConfirm()
    s().closeConfirm()
    expect(confirmed).toBe(true)
    expect(s().confirm).toBe(null)
  })

  it('lane policy (description) is stored on the lane', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    s().setLaneDescription(ns.id, 'Pull one at a time.')
    expect(s().lanes.find((l) => l.id === ns.id)?.description).toBe('Pull one at a time.')
    s().setLaneDescription(ns.id, undefined)
    expect(s().lanes.find((l) => l.id === ns.id)?.description).toBeUndefined()
  })

  it('a cell’s exit criteria are stored on the lane without moving a card', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    const placementsBefore = JSON.stringify(s().placements)
    // Blank texts and repeated ids are dropped, a long text is cut, and the list stops at 50.
    const sixty = Array.from({ length: 60 }, (_, n) => ({ id: `k${n}`, text: `Criterion ${n}` }))
    s().setLaneExitCriteria(ns.id, [{ id: 'blank', text: '   ' }, { id: 'k0', text: 'x'.repeat(2_500) }, { id: 'k0', text: 'twice' }, ...sixty])
    const kept = s().lanes.find((l) => l.id === ns.id)?.exitCriteria
    expect(kept).toHaveLength(50)
    expect(kept?.[0]).toEqual({ id: 'k0', text: 'x'.repeat(2_000) })
    s().setLaneExitCriteria(ns.id, [])
    expect('exitCriteria' in s().lanes.find((l) => l.id === ns.id)!).toBe(false)
    expect(JSON.stringify(s().placements)).toBe(placementsBefore)
  })

  it('writes nothing and logs nothing when the exit criteria stay the same', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    s().setLaneExitCriteria(ns.id, [{ id: 'k1', text: 'Reviewed' }, { id: 'k2', text: 'Paid' }])
    const lanes = s().lanes
    const logged = s().boardActivity?.length ?? 0
    s().setLaneExitCriteria(ns.id, [{ id: 'k1', text: 'Reviewed' }, { id: 'k2', text: 'Paid' }])
    s().setLaneExitCriteria(ns.id, [{ id: 'k1', text: 'Reviewed' }, { id: 'blank', text: '  ' }, { id: 'k2', text: 'Paid' }])
    expect(s().lanes).toBe(lanes)
    expect(s().boardActivity?.length ?? 0).toBe(logged)
    const ip = laneByName('b-atlas', 'In Progress')
    s().setLaneExitCriteria(ip.id, [])
    expect(s().lanes).toBe(lanes)
    expect(s().boardActivity?.length ?? 0).toBe(logged)
    s().setLaneExitCriteria(ns.id, [{ id: 'k1', text: 'Reviewed twice' }, { id: 'k2', text: 'Paid' }])
    expect(s().lanes).not.toBe(lanes)
    expect(s().boardActivity?.length ?? 0).toBe(logged + 1)
  })

  it('ticks exit criteria, refuses a move while one is open, and keeps the ticks after the card leaves', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    const ip = laneByName('b-atlas', 'In Progress')
    s().setLaneExitCriteria(ns.id, [{ id: 'k1', text: 'Reviewed' }, { id: 'k2', text: 'Paid' }])
    const checks = () => s().items.find((i) => i.id === 'st-email')?.criteriaChecks

    const log = () => s().items.find((i) => i.id === 'st-email')?.log ?? []
    const before = log().length
    s().toggleCriterionCheck('st-email', 'no-such-criterion')
    expect(checks()).toBeUndefined()
    expect(log()).toHaveLength(before)

    s().toggleCriterionCheck('st-email', 'k1')
    expect(checks()).toMatchObject([{ criterionId: 'k1' }])
    expect(typeof checks()?.[0].at).toBe('number')
    expect(log().at(-1)).toMatchObject({ kind: 'edited', note: 'Ticked exit criterion “Reviewed”' })

    // One of the two is still unticked, so the card cannot move forward out of its cell.
    const placement = s().placements.find((p) => p.itemId === 'st-email' && p.boardId === 'b-atlas')!
    expect(s().moveCard('st-email', 'b-atlas', ip.id)).toBe(false)
    expect(s().placements.find((p) => p.id === placement.id)?.laneId).toBe(ns.id)

    s().toggleCriterionCheck('st-email', 'k2')
    expect(log().at(-1)).toMatchObject({ kind: 'edited', note: 'Ticked exit criterion “Paid”' })
    expect(s().moveCard('st-email', 'b-atlas', ip.id)).toBe(true)
    expect(s().placements.find((p) => p.id === placement.id)?.laneId).toBe(ip.id)
    expect(checks()).toMatchObject([{ criterionId: 'k1' }, { criterionId: 'k2' }])

    // Unticking names the criterion while a lane still lists it; after the cell stopped asking,
    // an orphaned tick untick says what happened without inventing a name.
    s().toggleCriterionCheck('st-email', 'k1')
    expect(log().at(-1)).toMatchObject({ kind: 'edited', note: 'Unticked exit criterion “Reviewed”' })
    expect(checks()).toMatchObject([{ criterionId: 'k2' }])
    s().setLaneExitCriteria(ns.id, [])
    s().toggleCriterionCheck('st-email', 'k2')
    expect(log().at(-1)).toMatchObject({ kind: 'edited', note: 'Unticked exit criterion' })
    expect(checks()).toBeUndefined()

    s().archiveItems(['st-sso'])
    const archivedLog = s().items.find((i) => i.id === 'st-sso')!.log?.length ?? 0
    s().setLaneExitCriteria(ns.id, [{ id: 'k3', text: 'Again' }])
    s().toggleCriterionCheck('st-sso', 'k3')
    expect(s().items.find((i) => i.id === 'st-sso')?.criteriaChecks).toBeUndefined()
    expect(s().items.find((i) => i.id === 'st-sso')!.log?.length ?? 0).toBe(archivedLog)
  })

  it('lets a card move backwards out of a cell with open exit criteria without a notice', () => {
    const dev = laneByName('b-atlas', 'Dev')
    const committed = laneByName('b-atlas', 'Not Started')
    s().setLaneExitCriteria(dev.id, [{ id: 'k1', text: 'Reviewed' }])
    expect(s().moveCard('st-signup-form', 'b-atlas', committed.id)).toBe(true)
    expect(s().moveBlocked).toBeNull()
    expect(s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')?.laneId).toBe(committed.id)
  })

  it('a bulk move out of a cell with open exit criteria refuses the whole selection', () => {
    useStore.setState({ boardId: 'b-atlas' })
    const ns = laneByName('b-atlas', 'Not Started')
    const dev = laneByName('b-atlas', 'Dev')
    s().setLaneExitCriteria(ns.id, [{ id: 'k1', text: 'Reviewed' }])
    const before = JSON.stringify(s().placements)
    // A card in another cell joins the selection: the blocked card refuses the group as a whole.
    expect(s().moveCardsToLane(['st-sso', 'st-email'], dev.id)).toBe(false)
    expect(JSON.stringify(s().placements)).toBe(before)
    expect(s().moveBlocked).toMatchObject({
      boardId: 'b-atlas',
      headline: '2 cards were not moved',
      message: 'Committed has 1 unticked exit criterion.',
      criteria: [],
    })
    expect(s().moveBlocked?.itemId).toBeUndefined()
  })

  it('records a visible move notice naming the unticked criteria, and clears it on tick or dismissal', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    const ip = laneByName('b-atlas', 'In Progress')
    s().setLaneExitCriteria(ns.id, [{ id: 'k1', text: 'Reviewed' }, { id: 'k2', text: 'Paid' }])
    s().toggleCriterionCheck('st-email', 'k2')

    expect(s().moveCard('st-email', 'b-atlas', ip.id)).toBe(false)
    expect(s().moveBlocked).toMatchObject({
      boardId: 'b-atlas',
      headline: 'Email verification was not moved',
      message: 'Committed has 1 unticked exit criterion.',
      criteria: ['Reviewed'],
      itemId: 'st-email',
    })

    s().dismissMoveBlocked()
    expect(s().moveBlocked).toBeNull()

    // A repeated attempt brings the notice back; ticking the last criterion closes it.
    expect(s().moveCard('st-email', 'b-atlas', ip.id)).toBe(false)
    expect(s().moveBlocked?.itemId).toBe('st-email')
    s().toggleCriterionCheck('st-email', 'k1')
    expect(s().moveBlocked).toBeNull()

    // A successful move carries no stale notice.
    expect(s().moveCard('st-email', 'b-atlas', ip.id)).toBe(true)
    expect(s().moveBlocked).toBeNull()
  })

  it('persists collapsed columns, while selection/filters stay view-only', () => {
    const ip = laneByName('b-atlas', 'In Progress')
    s().toggleCollapse(ip.id)
    expect(persistedSlice(s()).collapsedLanes).toEqual({ [ip.id]: true })
    expect(persistedSlice(s()).lanes).toBeDefined() // the design is persisted

    s().setSearch('x')
    s().openItem('st-email')
    s().toggleMultiSelect('st-sso')
    const slice = persistedSlice(s())
    expect(slice.search).toBeUndefined()
    expect(slice.selectedItemId).toBeUndefined()
    expect(slice.multiSelect).toBeUndefined()
  })

  it('migrateState splits the old targetDate into a target end date', () => {
    const legacy = { items: [{ id: 'x', targetDate: '2026-05-01' }, { id: 'y' }] }
    const migrated = migrateState(legacy) as { items: { id: string; targetEndDate?: string; targetDate?: string }[] }
    expect(migrated.items[0].targetEndDate).toBe('2026-05-01')
    expect('targetDate' in migrated.items[0]).toBe(false)
    expect(migrated.items[1].targetEndDate).toBeUndefined()
  })

  it('migrateState turns a single assignee into a user-backed list', () => {
    const legacy = { items: [{ id: 'x', assignee: 'Maya Blake' }, { id: 'y' }] }
    const migrated = migrateState(legacy) as {
      items: { id: string; assignees?: string[]; assignee?: string }[]
      users: { id: string; name: string }[]
    }
    expect(migrated.users).toEqual([{ id: 'u-maya-blake', name: 'Maya Blake' }])
    expect(migrated.items[0].assignees).toEqual(['u-maya-blake'])
    expect('assignee' in migrated.items[0]).toBe(false)
    expect(migrated.items[1].assignees).toBeUndefined()
  })

  it('removing an empty cell of a split leaves the other where it is, cards and all', () => {
    s().selectBoard('b-atlas')
    const committed = laneByName('b-atlas', 'Not Started')
    s().splitLane(committed.id, 'columns')
    const cells = childrenOf(s().lanes, committed.id)
    expect(cells).toHaveLength(2)
    s().moveCard('st-email', 'b-atlas', cells[1].id)

    expect(s().removeLane(cells[0].id)).toBe(true)

    // The survivor holds the card, so it is not folded away — a fold would lift that card into the
    // parent, which is a move. The split stays a split of one until somebody adds or empties it.
    expect(childrenOf(s().lanes, committed.id).map((c) => c.id)).toEqual([cells[1].id])
    expect(s().placements.find((x) => x.itemId === 'st-email' && x.boardId === 'b-atlas')?.laneId).toBe(cells[1].id)
  })

  it('an empty split folds away, because the fold moves nothing', () => {
    // A fresh board's cells are empty, so this is the fold's own case.
    s().addBoard('Fresh', undefined, false)
    const fresh = s().boards.at(-1)!
    const backlog = laneByName(fresh.id, 'Backlog')
    s().splitLane(backlog.id, 'columns')
    const cells = childrenOf(s().lanes, backlog.id)

    expect(s().removeLane(cells[0].id)).toBe(true)
    // One child is not a split: the survivor folds away and the column is a cell again.
    expect(childrenOf(s().lanes, backlog.id)).toHaveLength(0)
    expect(s().lanes.some((l) => l.id === cells[0].id)).toBe(false)
  })

  it('the initiatives flow keeps its own rule: a cell retires with its initiative moved beside it', () => {
    s().selectBoard('b-atlas')
    // `init-signup` reads in the Not Started section; splitting it puts the initiative in cell A.
    const section = topLevelLanes(s().lanes, flow('b-atlas', 'initiatives')).find((l) => l.stage === 'committed')!
    s().splitLane(section.id, 'columns')
    const [cellA] = childrenOf(s().lanes, section.id)
    expect(s().placements.find((p) => p.itemId === 'init-signup' && p.boardId === 'b-atlas')!.laneId).toBe(cellA.id)

    // Retiring the cell is allowed — an initiative is arranged, not worked. The survivor folds
    // away (it is empty), so the initiative lands in the section itself, recorded as a move.
    expect(s().removeLane(cellA.id)).toBe(true)
    expect(s().placements.find((p) => p.itemId === 'init-signup')!.laneId).toBe(section.id)
    expect(childrenOf(s().lanes, section.id)).toHaveLength(0)
    const note = (s().items.find((i) => i.id === 'init-signup')!.log ?? []).at(-1)!
    expect(note.note).toContain('lane removed')
  })

  it('a parent is always an initiative', () => {
    const parentOf = (id: string) => decompositionParent(id, s().edges)
    // A card rolls up to an initiative.
    s().setParent('st-email', 'init-signup')
    expect(parentOf('st-email')).toBe('init-signup')

    // ...and not to another card, which is the edge that would let a loop start.
    s().setParent('st-email', 'st-signup-form')
    expect(parentOf('st-email')).toBe('init-signup')

    // An initiative's parent is another initiative, for the same reason.
    s().setParent('init-signup', 'init-onboarding')
    expect(parentOf('init-signup')).toBe('init-onboarding')
    s().setParent('init-signup', 'st-email')
    expect(parentOf('init-signup')).toBe('init-onboarding')

    // One parent, always: setting another replaces rather than adding.
    s().setParent('st-email', 'init-onboarding')
    expect(parentOf('st-email')).toBe('init-onboarding')
    expect(s().edges.filter((e) => e.kind === 'decomposition' && e.to === 'st-email')).toHaveLength(1)

    // And removing leaves it a root.
    s().setParent('st-email', null)
    expect(parentOf('st-email')).toBeUndefined()
  })

  it('a selection moves to another board, into that board\u2019s own drop cell', () => {
    s().selectBoard('b-atlas')
    const nova = leafLanes(s().lanes, flow('b-nova'))
    s().setBoardDefaultDropLane('b-nova', nova[1].id)

    s().moveCardsToBoard(['st-email', 'st-signup-form'], 'b-nova')

    const on = (boardId: string, itemId: string) => s().placements.filter((p) => p.boardId === boardId && p.itemId === itemId)
    // Gone from the board it left, and there exactly once on the one it arrived at.
    expect(on('b-atlas', 'st-email')).toHaveLength(0)
    expect(on('b-atlas', 'st-signup-form')).toHaveLength(0)
    expect(on('b-nova', 'st-email')).toHaveLength(1)
    expect(on('b-nova', 'st-email')[0].laneId).toBe(nova[1].id)
    expect(on('b-nova', 'st-signup-form')[0].laneId).toBe(nova[1].id)
    // They are on another board now, so they are not selected on this one.
    expect(s().multiSelect).toEqual([])

    // There and back again: one placement per board, never two.
    s().selectBoard('b-nova')
    s().moveCardsToBoard(['st-email'], 'b-atlas')
    expect(on('b-nova', 'st-email')).toHaveLength(0)
    expect(on('b-atlas', 'st-email')).toHaveLength(1)
  })

  it('a move keeps the Done stamp in step with the stage it lands in', () => {
    s().selectBoard('b-atlas')
    const done = laneByName('b-nova', 'Done')
    s().setBoardDefaultDropLane('b-nova', done.id)
    s().moveCardsToBoard(['st-email'], 'b-nova')
    // Landing in a Done cell stamps resolvedAt.
    expect(s().items.find((i) => i.id === 'st-email')?.resolvedAt).toBeTruthy()

    const backlog = laneByName('b-nova', 'Backlog')
    s().setBoardDefaultDropLane('b-nova', backlog.id)
    s().moveCardsToBoard(['st-email'], 'b-atlas') // back, then out again into Backlog
    s().selectBoard('b-atlas')
    s().moveCardsToBoard(['st-email'], 'b-nova')
    // ...and landing somewhere uncommitted un-resolves it, rather than leaving a stale stamp.
    expect(s().items.find((i) => i.id === 'st-email')?.resolvedAt).toBeFalsy()
  })

  it('a card lands in the cell the board named, and falls back when that cell is gone', () => {
    const atlas = () => s().boards.find((b) => b.id === 'b-atlas')
    const leaves = () => leafLanes(s().lanes, flow('b-atlas'))
    // Unnamed: the first leaf, which is where it went before a board could say.
    expect(defaultDropLane(atlas(), s().flows, s().lanes, 'b-atlas')?.id).toBe(leaves()[0].id)

    const chosen = leaves()[leaves().length - 1]
    s().setBoardDefaultDropLane('b-atlas', chosen.id)
    expect(atlas()?.defaultDropLaneId).toBe(chosen.id)
    expect(defaultDropLane(atlas(), s().flows, s().lanes, 'b-atlas')?.id).toBe(chosen.id)

    // A named cell that has been deleted — or split away — is not a reason to refuse a card.
    s().setBoardDefaultDropLane('b-atlas', 'lane-that-is-gone')
    expect(defaultDropLane(atlas(), s().flows, s().lanes, 'b-atlas')?.id).toBe(leaves()[0].id)

    // Clearing it goes back to the first leaf.
    s().setBoardDefaultDropLane('b-atlas', undefined)
    expect(atlas()?.defaultDropLaneId).toBeUndefined()
  })

  it('a new card gets the board default, or a sane one if that is not a card type', () => {
    const atlas = () => s().boards.find((b) => b.id === 'b-atlas')
    // Every card type is on every board — a type is a workspace-wide label, so there is no
    // per-board subset to restrict it with, only a choice of which one a new card starts as.
    // None is the built-in card type, always offered.
    expect(cardTypes(s().issueTypes).map((t) => t.id)).toEqual(['t-none', 't-story', 't-epic', 't-bug', 't-spike', 't-task'])
    expect(boardCardTypeId(atlas(), s().issueTypes)).toBe('t-story')

    // A board may deliberately start new cards with no type.
    s().setBoardDefaultCardType('b-atlas', 't-none')
    expect(boardCardTypeId(atlas(), s().issueTypes)).toBe('t-none')

    s().setBoardDefaultCardType('b-atlas', 't-bug')
    expect(boardCardTypeId(atlas(), s().issueTypes)).toBe('t-bug')

    // A default that is not a card type — the reserved Initiative — falls back to the first.
    s().setBoardDefaultCardType('b-atlas', 't-initiative')
    expect(boardCardTypeId(atlas(), s().issueTypes)).toBe('t-story')
  })

  it('justify mode holds a move until a reason is given, then records it', () => {
    const ns = laneByName('b-atlas', 'Not Started') // limit 1, already holds a card
    s().setBoardWipEnforcement('b-atlas', 'justify')
    s().moveCard('st-signup-form', 'b-atlas', ns.id)
    // Held: no move yet, but a prompt was raised.
    expect(s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')?.laneId).not.toBe(ns.id)
    expect(s().wipPrompt?.laneName).toBe('Committed')
    expect(s().wipPrompt?.limit).toBe(1)

    s().confirmWipPrompt('Signed off by the PO')
    expect(s().wipPrompt).toBe(null)
    expect(s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')?.laneId).toBe(ns.id)
    const item = s().items.find((i) => i.id === 'st-signup-form')!
    expect(item.lastMoveReason).toBe('Signed off by the PO')
    expect(item.log?.some((e) => e.kind === 'limit' && e.note === 'Signed off by the PO')).toBe(true)
  })

  it('justify mode: cancelling the prompt drops the move', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    s().setBoardWipEnforcement('b-atlas', 'justify')
    const before = s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')?.laneId
    s().moveCard('st-signup-form', 'b-atlas', ns.id)
    s().cancelWipPrompt()
    expect(s().wipPrompt).toBe(null)
    expect(s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')?.laneId).toBe(before)
  })

  /**
   * A drop is a move *and* a position, and the two used to be written independently: the seam
   * was asked first and the position written regardless, so a card landed in a lane the policy
   * had just refused it, with no reason recorded and nothing to answer. The seam's answer is what
   * the caller reads now.
   */
  it('a refused move answers false, so a caller with a position writes none', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    s().setBoardWipEnforcement('b-atlas', 'block')
    const before = s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')?.laneId
    expect(s().moveCard('st-signup-form', 'b-atlas', ns.id, { index: 0 })).toBe(false)
    expect(s().wipPrompt).toBe(null)
    expect(s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')?.laneId).toBe(before)
  })

  it('a held move answers false and keeps the place, so answering lands the card there', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    s().setBoardWipEnforcement('b-atlas', 'justify')
    const before = s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')?.laneId
    expect(s().moveCard('st-signup-form', 'b-atlas', ns.id, { index: 0 })).toBe(false)
    expect(s().wipPrompt?.index).toBe(0)
    // Held means held: nothing moved while the question is open.
    expect(s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')?.laneId).toBe(before)

    s().confirmWipPrompt('Signed off by the PO')
    const landed = s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')!
    expect(landed.laneId).toBe(ns.id)
    // Where the gesture put it, not at the end of the lane.
    expect(landed.rank).toBe(0)
    expect(s().items.find((i) => i.id === 'st-signup-form')?.lastMoveReason).toBe('Signed off by the PO')
  })

  it('cancelling a held drop leaves the card exactly where it was', () => {
    const ns = laneByName('b-atlas', 'Not Started')
    s().setBoardWipEnforcement('b-atlas', 'justify')
    const before = s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')!
    expect(s().moveCard('st-signup-form', 'b-atlas', ns.id, { index: 0 })).toBe(false)
    s().cancelWipPrompt()
    expect(s().wipPrompt).toBe(null)
    const now = s().placements.find((p) => p.itemId === 'st-signup-form' && p.boardId === 'b-atlas')!
    expect(now.laneId).toBe(before.laneId)
    expect(now.rank).toBe(before.rank)
    expect(s().items.find((i) => i.id === 'st-signup-form')?.lastMoveReason).toBeUndefined()
  })

  it('bulk target dates, block/unblock and assignee removal', () => {
    s().setItemsTargetStart(['st-email'], '2026-01-05')
    s().setItemsTargetEnd(['st-email'], '2026-02-05')
    expect(s().items.find((i) => i.id === 'st-email')?.targetStartDate).toBe('2026-01-05')
    expect(s().items.find((i) => i.id === 'st-email')?.targetEndDate).toBe('2026-02-05')
    s().setItemsTargetEnd(['st-email'], undefined)
    expect(s().items.find((i) => i.id === 'st-email')?.targetEndDate).toBeUndefined()
    s().setItemsDueDate(['st-email', 'st-sso'], '2026-03-01')
    expect(['st-email', 'st-sso'].map((id) => s().items.find((i) => i.id === id)?.dueDate)).toEqual(['2026-03-01', '2026-03-01'])
    s().setItemsDueDate(['st-email'], 'tomorrow')
    expect(s().items.find((i) => i.id === 'st-email')?.dueDate).toBe('2026-03-01')
    s().setItemsDueDate(['st-email', 'st-sso'], undefined)
    expect(['st-email', 'st-sso'].map((id) => s().items.find((i) => i.id === id)?.dueDate)).toEqual([undefined, undefined])

    s().blockItems(['st-email', 'st-sso'], 'Waiting on legal')
    expect(s().items.find((i) => i.id === 'st-email')?.blocked).toBe(true)
    expect(s().items.find((i) => i.id === 'st-email')?.blockedReason).toBe('Waiting on legal')
    expect(s().items.find((i) => i.id === 'st-email')?.log?.some((e) => e.kind === 'blocked')).toBe(true)
    s().unblockItems(['st-email', 'st-sso'])
    expect(s().items.find((i) => i.id === 'st-sso')?.blocked).toBe(false)

    const uid = s().users.find((u) => u.name === 'Maya Blake')!.id
    s().addItemsAssignee(['st-email'], uid)
    expect(s().items.find((i) => i.id === 'st-email')?.assignees).toEqual([uid])
    s().removeItemsAssignee(['st-email'], uid)
    expect(s().items.find((i) => i.id === 'st-email')?.assignees).toBeUndefined()
  })

  it('refuses a backwards target window and malformed days, while allowing open or one-day windows', () => {
    const item = () => s().items.find((i) => i.id === 'st-email')!
    expect(s().setItemFields('st-email', { targetStartDate: '2026-11-02', targetEndDate: '2026-11-27' })).toBe(true)
    const revBefore = item().rev
    expect(s().setItemFields('st-email', { targetStartDate: '2026-11-28' })).toBe(false)
    expect(item().targetStartDate).toBe('2026-11-02')
    expect(item().rev).toBe(revBefore)
    expect(s().setItemFields('st-email', { targetEndDate: '2026-11-01' })).toBe(false)
    expect(item().targetEndDate).toBe('2026-11-27')
    expect(s().setItemFields('st-email', { targetStartDate: '2026-11-27' })).toBe(true)
    expect(item().targetStartDate).toBe('2026-11-27')

    // A day that does not exist is refused rather than stored as a string.
    expect(s().setItemFields('st-email', { targetStartDate: '2026-02-30' })).toBe(false)
    expect(s().setItemFields('st-email', { dueDate: '2026-04-31' })).toBe(false)
    expect(item().targetStartDate).toBe('2026-11-27')

    // Clearing an end leaves an open window, and a later start is valid there.
    expect(s().setItemFields('st-email', { targetEndDate: undefined, targetStartDate: '2026-12-15' })).toBe(true)
    expect(item().targetStartDate).toBe('2026-12-15')
    expect(item().targetEndDate).toBeUndefined()
    expect(s().setItemFields('st-email', { targetEndDate: '2026-12-14' })).toBe(false)
    expect(s().setItemFields('st-email', { targetEndDate: '2026-12-15' })).toBe(true)
    expect(item().targetEndDate).toBe('2026-12-15')
  })

  it('refuses a bulk target date that would reverse any selected card', () => {
    const startOf = (id: string) => s().items.find((i) => i.id === id)?.targetStartDate
    const endOf = (id: string) => s().items.find((i) => i.id === id)?.targetEndDate
    expect(s().setItemsTargetStart(['st-email', 'st-sso'], '2026-11-02')).toBe(true)
    expect(s().setItemsTargetEnd(['st-email', 'st-sso'], '2026-11-27')).toBe(true)
    // A start after either end refuses the whole selection: neither card's start changes.
    expect(s().setItemsTargetStart(['st-email', 'st-sso'], '2026-12-01')).toBe(false)
    expect([startOf('st-email'), startOf('st-sso')]).toEqual(['2026-11-02', '2026-11-02'])
    expect(s().setItemsTargetEnd(['st-email', 'st-sso'], '2026-10-01')).toBe(false)
    expect([endOf('st-email'), endOf('st-sso')]).toEqual(['2026-11-27', '2026-11-27'])
    // An impossible day is refused too; clearing the end opens the window.
    expect(s().setItemsTargetStart(['st-email', 'st-sso'], '2026-02-30')).toBe(false)
    expect(s().setItemsTargetEnd(['st-email', 'st-sso'], undefined)).toBe(true)
    expect(s().setItemsTargetStart(['st-email', 'st-sso'], '2026-12-01')).toBe(true)
    expect([startOf('st-email'), startOf('st-sso')]).toEqual(['2026-12-01', '2026-12-01'])
  })

  it('bulk priority and tags write every selected item and refuse labels from another board', () => {
    const ids = ['st-email', 'st-sso']
    s().setItemsPriority(ids, 'high')
    expect(ids.map((id) => s().items.find((i) => i.id === id)?.priority)).toEqual(['high', 'high'])
    s().setItemsPriority(ids, undefined)
    expect(ids.map((id) => s().items.find((i) => i.id === id)?.priority)).toEqual([undefined, undefined])

    const security = s().addTag('b-atlas', 'security', '#f43f5e')!
    s().addItemsTag('b-atlas', ids, security)
    expect(ids.map((id) => s().items.find((i) => i.id === id)?.tagIds)).toEqual([[security], [security]])
    // Adding twice does not duplicate; a tag from another board is refused.
    s().addItemsTag('b-atlas', ids, security)
    expect(s().items.find((i) => i.id === 'st-email')?.tagIds).toEqual([security])
    const foreign = s().addTag('b-nova', 'data', '#8b5cf6')!
    s().addItemsTag('b-atlas', ids, foreign)
    expect(s().items.find((i) => i.id === 'st-email')?.tagIds).toEqual([security])

    s().clearItemsTags(ids)
    expect(ids.map((id) => s().items.find((i) => i.id === id)?.tagIds)).toEqual([undefined, undefined])
  })

  it('reschedules through one atomic seam, logging dates and refusing the whole write', () => {
    const datesOf = (id: string) => {
      const item = s().items.find((entry) => entry.id === id)!
      return { start: item.targetStartDate, end: item.targetEndDate, due: item.dueDate, rev: item.rev ?? 0, log: item.log ?? [] }
    }
    expect(s().setSchedule([{ id: 'st-email', patch: { targetStartDate: '2026-11-02', targetEndDate: '2026-11-27' } }])).toBe(true)
    const changed = datesOf('st-email')
    expect([changed.start, changed.end]).toEqual(['2026-11-02', '2026-11-27'])
    expect(changed.log.some((entry) => entry.note === 'target start: none → 2026-11-02')).toBe(true)
    expect(changed.log.some((entry) => entry.note === 'target end: none → 2026-11-27')).toBe(true)

    // A reversed window anywhere refuses the batch; neither item moves or revises.
    const beforeEmail = datesOf('st-email')
    const beforeSso = datesOf('st-sso')
    expect(
      s().setSchedule([
        { id: 'st-email', patch: { dueDate: '2026-12-01' } },
        { id: 'st-sso', patch: { targetStartDate: '2026-12-05', targetEndDate: '2026-12-01' } },
      ]),
    ).toBe(false)
    expect(datesOf('st-email').due).toBe(beforeEmail.due)
    expect(datesOf('st-email').rev).toBe(beforeEmail.rev)
    expect(datesOf('st-sso').rev).toBe(beforeSso.rev)

    // Malformed days and unknown items are refused too.
    expect(s().setSchedule([{ id: 'st-email', patch: { dueDate: '2026-02-30' } }])).toBe(false)
    expect(s().setSchedule([{ id: 'nope', patch: { dueDate: '2026-12-01' } }])).toBe(false)

    // A viewing role, a filed-away item and somebody else's lease each refuse untouched.
    try {
      useAuth.setState({
        user: { id: 'u-viewer', name: 'Viewer', email: 'v@example.com', role: 'viewer' },
      } as never)
      expect(s().setSchedule([{ id: 'st-email', patch: { dueDate: '2026-12-01' } }])).toBe(false)
      expect(datesOf('st-email').due).toBe(beforeEmail.due)
    } finally {
      useAuth.setState({ user: null })
    }
    s().archiveItems(['st-sso'])
    expect(s().setSchedule([{ id: 'st-sso', patch: { dueDate: '2026-12-01' } }])).toBe(false)
    usePresence.setState({
      locks: {
        'st-email': {
          itemId: 'st-email',
          userId: 'u-other',
          sessionId: 'other-session',
          holderName: 'Someone else',
          expiresAt: new Date(Date.now() + 60_000).toISOString(),
        },
      },
    })
    try {
      expect(s().setSchedule([{ id: 'st-email', patch: { dueDate: '2026-12-01' } }])).toBe(false)
      expect(datesOf('st-email').due).toBe(beforeEmail.due)
    } finally {
      usePresence.setState({ locks: {} })
    }

    // The milestone convention is just collapsing both target dates to one day.
    expect(s().setSchedule([{ id: 'st-email', patch: { targetEndDate: '2026-11-02' } }])).toBe(true)
    expect([datesOf('st-email').start, datesOf('st-email').end]).toEqual(['2026-11-02', '2026-11-02'])
  })

  it('a due date is one day, written to the log, and the same on an initiative', () => {
    const rollBefore = rollupOf('init-signup', graph())
    const statusBefore = statusOf('init-signup', graph())
    s().setDueDate('st-email', '2026-12-01')
    const dated = s().items.find((i) => i.id === 'st-email')!
    expect(dated.dueDate).toBe('2026-12-01')
    // The edit is part of the record, in the same words as the other field edits.
    expect(dated.log?.some((e) => e.kind === 'edited' && e.note === 'due date: none → 2026-12-01')).toBe(true)

    // Empty clears it, and clearing is a change worth recording too.
    s().setDueDate('st-email', '')
    expect(s().items.find((i) => i.id === 'st-email')?.dueDate).toBeUndefined()
    expect(s().items.find((i) => i.id === 'st-email')?.log?.some((e) => e.note === 'due date: 2026-12-01 → none')).toBe(true)

    // A deadline is not a size: an initiative keeps one, and nothing about it moves.
    s().setDueDate('init-signup', '2026-12-24')
    expect(s().items.find((i) => i.id === 'init-signup')?.dueDate).toBe('2026-12-24')
    expect(rollupOf('init-signup', graph())).toEqual(rollBefore)
    expect(statusOf('init-signup', graph())).toEqual(statusBefore)

    // Something that is not a day is refused rather than stored: a date input cannot produce it,
    // and a promise nobody can read is worse than none.
    s().setDueDate('st-email', '2026-12-01')
    s().setDueDate('st-email', 'tomorrow')
    expect(s().items.find((i) => i.id === 'st-email')?.dueDate).toBe('2026-12-01')

    // A stale id, and filed-away work: the archive is read-only until it is restored.
    s().setDueDate('no-such-item', '2026-12-01')
    s().archiveItems(['st-sso'])
    s().setDueDate('st-sso', '2026-12-01')
    expect(s().items.find((i) => i.id === 'st-sso')?.dueDate).toBeUndefined()
  })

  it('an imported board brings a source’s due date as a due date, not as a target window', () => {
    const cardType = s().issueTypes.find((t) => t.name === 'User Story') ?? s().issueTypes[0]
    const boardId = s().importBoard({
      source: 'trello',
      boardName: 'Imported',
      defaultTypeId: cardType.id,
      lanes: [{ key: 'list-todo', parentKey: null, name: 'To do', stage: 'notStarted', order: 0 }],
      cards: [
        {
          key: 'card-1',
          title: 'Promised work',
          typeId: cardType.id,
          laneKey: 'list-todo',
          assigneeIds: [],
          tagKeys: [],
          checklist: [],
          createdAt: Date.now(),
          dueDate: '2026-10-10',
          sourceKey: 'card-1',
        },
      ],
      tags: [],
      warnings: [],
    })
    const placed = s().placements.find((p) => p.boardId === boardId)!
    const imported = s().items.find((i) => i.id === placed.itemId)!
    // One date in the source means one promise here — not a plan span invented around it.
    expect(imported.dueDate).toBe('2026-10-10')
    expect(imported.targetEndDate).toBeUndefined()
    expect(imported.targetStartDate).toBeUndefined()
  })

  it('an external link is a label and a web address, written once and cleared together', () => {
    expect(s().setExternalLink('st-email', 'ATLAS-431', 'https://jira.example.com/browse/ATLAS-431')).toBe(true)
    const linked = s().items.find((i) => i.id === 'st-email')!
    expect(linked.externalLabel).toBe('ATLAS-431')
    expect(linked.externalUrl).toBe('https://jira.example.com/browse/ATLAS-431')
    // One line for the change, not one per field.
    expect(linked.log?.filter((e) => e.note?.startsWith('external link:')).map((e) => e.note)).toEqual([
      'external link: none → ATLAS-431',
    ])

    // A scheme a browser must not follow is refused, and nothing is written or logged.
    const logs = s().items.find((i) => i.id === 'st-email')?.log?.length
    expect(s().setExternalLink('st-email', 'Bad', 'javascript:alert(1)')).toBe(false)
    expect(s().items.find((i) => i.id === 'st-email')?.externalUrl).toBe('https://jira.example.com/browse/ATLAS-431')
    expect(s().items.find((i) => i.id === 'st-email')?.log?.length).toBe(logs)

    // Clearing the address clears the label with it: a label with nowhere to go is not a link.
    expect(s().setExternalLink('st-email', 'ATLAS-431', '')).toBe(true)
    expect(s().items.find((i) => i.id === 'st-email')?.externalUrl).toBeUndefined()
    expect(s().items.find((i) => i.id === 'st-email')?.externalLabel).toBeUndefined()
    expect(s().items.find((i) => i.id === 'st-email')?.log?.at(-1)?.note).toBe('external link: ATLAS-431 → none')

    // Filed-away work is read-only, as every other edit is.
    s().archiveItems(['st-sso'])
    expect(s().setExternalLink('st-sso', 'X', 'https://example.com')).toBe(false)
    expect(s().items.find((i) => i.id === 'st-sso')?.externalUrl).toBeUndefined()
  })

  it('migrateState turns the old board level into a band', () => {
    const migrated = migrateState({
      boards: [
        { id: 'x', name: 'X' }, // no level → operational
        { id: 'y', name: 'Y', level: 'portfolio', teamBoardIds: ['x'] }, // → coordination
        { id: 'z', name: 'Z', level: 'project' }, // → coordination (it was inert)
        { id: 't', name: 'T', level: 'team' }, // → operational
      ],
      flows: [
        { id: 'f-x-cards', boardId: 'x', kind: 'cards', name: 'Cards', order: 0 },
        { id: 'f-x-init', boardId: 'x', kind: 'initiatives', name: 'Initiatives', order: 0 },
      ],
    }) as { boards: { id: string; band: string; level?: string; linkedWorkflows?: { boardId: string; flowId: string }[] }[] }
    expect(migrated.boards.map((b) => b.band)).toEqual(['team', 'program', 'program', 'team'])
    expect(migrated.boards[1].linkedWorkflows).toEqual([{ boardId: 'x', flowId: 'f-x-init' }])
    expect('level' in migrated.boards[1]).toBe(false)
  })

  it('migrateState turns old board links into their board’s initiatives workflow', () => {
    const migrated = migrateState({
      boards: [
        {
          id: 'p',
          name: 'Program',
          band: 'program',
          description: '',
          linkedBoardIds: ['t', 'u'],
          linkedWorkflows: [{ boardId: 't', flowId: 'f-t-cards' }],
        },
      ],
      flows: [
        { id: 'f-t-cards', boardId: 't', kind: 'cards', name: 'Cards', order: 0 },
        { id: 'f-t-init', boardId: 't', kind: 'initiatives', name: 'Initiatives', order: 0 },
        { id: 'f-u-init', boardId: 'u', kind: 'initiatives', name: 'Initiatives', order: 0 },
      ],
    }) as { boards: { linkedBoardIds?: string[]; linkedWorkflows?: { boardId: string; flowId: string }[] }[] }
    expect(migrated.boards[0].linkedWorkflows).toEqual([
      { boardId: 't', flowId: 'f-t-cards' },
      { boardId: 't', flowId: 'f-t-init' },
      { boardId: 'u', flowId: 'f-u-init' },
    ])
    expect('linkedBoardIds' in migrated.boards[0]).toBe(false)
  })

  it('migrateState drops linked workflows from a portfolio board and keeps a program’s (v46)', () => {
    const migrated = migrateState({
      boards: [
        {
          id: 's',
          name: 'Strategy',
          band: 'portfolio',
          description: '',
          linkedWorkflows: [{ boardId: 'p', flowId: 'f-p-init' }],
        },
        {
          id: 'p',
          name: 'Program',
          band: 'program',
          description: '',
          linkedWorkflows: [{ boardId: 't', flowId: 'f-t-init' }],
        },
      ],
    }) as { boards: { id: string; linkedWorkflows?: { boardId: string; flowId: string }[] }[] }
    expect('linkedWorkflows' in migrated.boards[0]).toBe(false)
    expect(migrated.boards[1].linkedWorkflows).toEqual([{ boardId: 't', flowId: 'f-t-init' }])
  })

  it('migrateState drops the per-board card type subset (v27)', () => {
    const stale = {
      boards: [{ id: 'b', name: 'B', cardTypeIds: ['t-bug'] }],
      boardTemplates: [{ id: 't', name: 'T', lanes: [], cardTypeIds: ['t-bug'] }],
    }
    const migrated = migrateState(stale) as unknown as { boards: Record<string, unknown>[]; boardTemplates: Record<string, unknown>[] }
    expect('cardTypeIds' in migrated.boards[0]).toBe(false)
    expect('cardTypeIds' in migrated.boardTemplates[0]).toBe(false)
  })

  it('migratePersisted never replaces a workspace below the floor with the demo', () => {
    const stale = { boards: [{ id: 'b-portfolio', name: 'P', level: 'portfolio' }], lanes: [], placements: [] }
    // Below the migration floor there is no migration, only a guess — so it refuses. The boot
    // check has already moved the slice aside by then; the demo is never offered as the workspace.
    expect(() => migratePersisted(stale, 8)).toThrow(/version 8/)
    // And from the floor up, the persisted boards are the ones that come through.
    const kept = migratePersisted(stale, 9) as { boards: { id: string }[] }
    expect(kept.boards.length).toBe(1)
    expect(kept.boards[0].id).toBe('b-portfolio')
  })
})

/**
 * The revision: one counter per item, bumped by every accepted change to its own content.
 *
 * The table below is the point. A new mutator belongs in it — that is the cost of the seam being
 * a convention rather than a type, and the reason it is written as a list rather than one happy
 * path: a mutator that stops bumping fails here by name.
 */
describe("an item's revision", () => {
  beforeEach(() => resetToFixture())

  const card = 'st-signup-form'
  const other = 'st-email'
  const initiative = 'init-welcome'
  // A tag and a person the card does not already carry: a mutator that changes nothing is a
  // refusal, not a revision, and the table is about changes.
  const freshTag = () => {
    // The fixture's board defines no tags, so the tag is made for this test: a tag is a label,
    // and the mutator refuses one the board does not offer.
    const id = s().addTag('b-atlas', `probe ${revOf(card)}`, '#64748b')
    if (!id) throw new Error('the board refused the tag')
    return id
  }
  const freshPerson = () => {
    const item = s().items.find((i) => i.id === card)!
    return s().users.find((u) => !(item.assignees ?? []).includes(u.id))!.id
  }
  const revOf = (id: string) => s().items.find((i) => i.id === id)?.rev ?? 0

  const mutators: { name: string; run: () => void; target: string }[] = [
    { name: 'setItemFields', run: () => s().setItemFields(card, { title: 'Renamed' }), target: card },
    { name: 'setSchedule', run: () => s().setSchedule([{ id: card, patch: { targetStartDate: '2026-11-02' } }]), target: card },
    { name: 'toggleItemTag', run: () => s().toggleItemTag('b-atlas', card, freshTag()), target: card },
    { name: 'addAssignee', run: () => s().addAssignee(card, freshPerson()), target: card },
    { name: 'addItemsAssignee', run: () => s().addItemsAssignee([card, other], 'u-jt'), target: other },
    { name: 'clearItemsAssignees', run: () => s().clearItemsAssignees([card]), target: card },
    { name: 'setItemsType', run: () => s().setItemsType([card], 't-bug'), target: card },
    { name: 'blockItem', run: () => s().blockItem(card, 'waiting on legal'), target: card },
    { name: 'unblockItem', run: () => s().unblockItem(card, 'cleared'), target: card },
    { name: 'addChecklistItem', run: () => s().addChecklistItem(card, 'one thing'), target: card },
    { name: 'setParent', run: () => s().setParent(card, initiative), target: card },
    { name: 'setParents', run: () => s().setParents([card, other], initiative), target: other },
    { name: 'addDependency', run: () => s().addDependency(other, card, 'waits'), target: card },
    { name: 'logTextEdit', run: () => s().logTextEdit(card, 'title', 'before'), target: card },
    { name: 'archiveItem', run: () => s().archiveItem(card), target: card },
    { name: 'archiveItems', run: () => s().archiveItems([card]), target: card },
    { name: 'archiveDoneInLane', run: () => s().archiveDoneInLane(laneByName('b-atlas', 'Done').id), target: 'st-signup-design' },
  ]

  it.each(mutators)('$name bumps the item it changed', ({ run, target }) => {
    const before = revOf(target)
    run()
    expect(revOf(target)).toBe(before + 1)
  })

  it('counts every accepted change, and nothing else', () => {
    const start = revOf(card)
    s().setItemFields(card, { title: 'Once' })
    s().setItemFields(card, { title: 'Twice' })
    expect(revOf(card)).toBe(start + 2)
  })

  it('reads an item written before revisions existed, and revises it from one', () => {
    // The fixture is old data: no item carries a revision yet.
    expect(s().items.every((i) => i.rev === undefined)).toBe(true)
    s().setItemFields(card, { title: 'First change' })
    expect(revOf(card)).toBe(1)
  })

  it('has no content write outside the seam', () => {
    // The seam is a convention, not a type, so this is what keeps it honest: a raw item map is a
    // write that skipped the revision. The number is the placement actions, the Done stamp in
    // `placeCard`, and the seam's own map — it is here so that adding another is a decision someone
    // takes rather than something that slips past. The maps that left this file are the moves':
    // they live in `src/domain/move.ts` now, and a move is arrangement, so it never bumps a
    // revision — the rule those maps were an exception to. A bulk move uses that same domain rule,
    // so it no longer has a map here either. The queue's adopt-the-server's-answer map lives in
    // `store/sync.ts`; the count covers the store and its write queue together.
    const raw = [...storeSource.matchAll(/state\.items\.map\(/g)].length +
      [...storeSyncSource.matchAll(/state\.items\.map\(/g)].length +
      [...storeWorkspaceSource.matchAll(/state\.items\.map\(/g)].length
    expect(raw).toBe(7)
  })

  it('is not moved by a placement: a dragged card keeps its revision', () => {
    s().setItemFields(card, { title: 'Settled' })
    const before = revOf(card)
    const lane = laneByName('b-atlas', 'Not Started').id
    s().moveCard(card, 'b-atlas', lane)
    s().moveCardToIndex(card, 'b-atlas', lane, 0)
    expect(revOf(card)).toBe(before)
    // The move is still on its history: arrangement is recorded, it just is not a revision.
    expect(s().items.find((i) => i.id === card)?.log?.some((e) => e.kind === 'moved')).toBe(true)
  })
})

describe('who made a change', () => {
  beforeEach(() => resetToFixture())

  const entryOf = (id: string) => s().items.find((i) => i.id === id)!.log!.at(-1)!

  it('stamps new entries with the identity, and omits it when nobody is named', () => {
    // Nobody has said who they are: the entry says what happened and stops there.
    s().logTextEdit('st-signup-form', 'title', 'before')
    expect(entryOf('st-signup-form').by).toBeUndefined()

    s().setUser('u-mb')
    s().logTextEdit('st-signup-form', 'title', 'before too')
    expect(entryOf('st-signup-form').by).toBe('u-mb')
  })

  it('leaves the history written before identities alone', () => {
    // The fixture is old data: its entries have no author, and none is invented for them.
    const before = s().items.flatMap((i) => i.log ?? [])
    expect(before.length).toBeGreaterThan(0)
    expect(before.every((e) => e.by === undefined)).toBe(true)

    // A new entry is stamped; the old ones still are not.
    s().setUser('u-mb')
    s().logTextEdit('st-signup-form', 'title', 'before')
    const log = s().items.find((i) => i.id === 'st-signup-form')!.log ?? []
    expect(log.at(-1)?.by).toBe('u-mb')
    expect(log.slice(0, -1).every((e) => e.by === undefined)).toBe(true)
  })

  it('stamps a move, which is a history even though it is not a revision', () => {
    s().setUser('u-ds')
    s().moveCard('st-signup-form', 'b-atlas', laneByName('b-atlas', 'Done').id)
    const moved = s()
      .items.find((i) => i.id === 'st-signup-form')!
      .log!.filter((e) => e.kind === 'moved')
      .at(-1)!
    expect(moved.by).toBe('u-ds')
  })
})

describe('timeline view state', () => {
  beforeEach(() => resetToFixture())

  it('setTimeline(true) selects the timeline and closes the other views', () => {
    s().setDashboard(true)
    s().setTimeline(true)
    expect(s().showTimeline).toBe(true)
    expect(s().showDashboard).toBe(false)
    expect(s().showArchive).toBe(false)
    expect(s().showBoards).toBe(false)
  })

  it('tabs select — selecting the same tab twice stays on it', () => {
    s().setTimeline(true)
    s().setTimeline(true)
    expect(s().showTimeline).toBe(true)
  })

  it('the Board tab is the board itself — every view flag clears, the workspace with it', () => {
    s().setTimeline(true)
    s().setBoards(true)
    s().setBoard()
    expect(s().showTimeline).toBe(false)
    expect(s().showBoards).toBe(false)
    expect(s().showDashboard).toBe(false)
    expect(s().showArchive).toBe(false)
  })

  it('selecting a board leaves the timeline', () => {
    s().setTimeline(true)
    s().selectBoard('b-atlas')
    expect(s().showTimeline).toBe(false)
  })

  it('the timeline flag is view state — never persisted', () => {
    s().setTimeline(true)
    expect(persistedSlice(s())).not.toHaveProperty('showTimeline')
  })
})

describe('the flows of a board', () => {
  beforeEach(() => {
    resetToFixture()
    // The fixture opens on the portfolio board; this is team work.
    s().selectBoard('b-atlas')
  })

  it('gives a board another cards flow, with its own three typed columns', () => {
    const id = s().addCardsFlow()!
    expect(id).toBeTruthy()
    const flow = s().flows.find((f) => f.id === id)!
    expect(flow).toMatchObject({ boardId: 'b-atlas', kind: 'cards', name: 'Cards Workflow 2', order: 2 })
    // Its own tree, starting where every flow starts — four typed columns, one cell each.
    expect(s().lanes.filter((l) => l.flowId === id)).toHaveLength(4)
    expect(topLevelLanes(s().lanes, id).map((l) => l.stage)).toEqual(['committed', 'inProgress', 'done'])
    // The work stays where it was: a new flow is an empty one.
    expect(leafLanes(s().lanes, id).every((l) => !s().placements.some((p) => p.laneId === l.id))).toBe(true)
  })

  it('copies a cards flow’s columns and description, and leaves its cards behind', () => {
    const source = flow('b-atlas')
    s().setFlowDescription(source, 'Delivery and support.')
    const sourceLanes = s().lanes.filter((l) => l.flowId === source)
    const sourcePlacements = s().placements.filter((p) => sourceLanes.some((l) => l.id === p.laneId))

    const id = s().copyCardsFlow(source)!
    const copy = s().flows.find((f) => f.id === id)!
    expect(copy).toMatchObject({ boardId: 'b-atlas', kind: 'cards', name: 'Cards Copy', description: 'Delivery and support.' })
    expect(cardsFlows(s().flows, 'b-atlas').at(-1)?.id).toBe(id)

    const copiedLanes = s().lanes.filter((l) => l.flowId === id)
    expect(copiedLanes).toHaveLength(sourceLanes.length)
    expect(copiedLanes.every((l) => !sourceLanes.some((src) => src.id === l.id))).toBe(true)
    // The tree is the same design: the same names, stages, limits and parent relationships.
    const shape = (lanes: Lane[]) => {
      const nameOf = new Map(lanes.map((l) => [l.id, l.name]))
      return lanes
        .map((l) => `${l.name}|${l.parentId ? nameOf.get(l.parentId) : 'root'}|${l.stage ?? ''}|${l.wipLimit ?? ''}|${l.orientation ?? ''}|${l.description ?? ''}`)
        .sort()
    }
    expect(shape(copiedLanes)).toEqual(shape(sourceLanes))
    // No card moved or duplicated: the source still holds every placement it had, the copy none.
    expect(s().placements.filter((p) => sourceLanes.some((l) => l.id === p.laneId))).toHaveLength(sourcePlacements.length)
    expect(s().placements.some((p) => copiedLanes.some((l) => l.id === p.laneId))).toBe(false)
    // Copying an initiatives flow is refused, and a second copy does not collide by name.
    expect(s().copyCardsFlow(flow('b-atlas', 'initiatives'))).toBeUndefined()
    const second = s().copyCardsFlow(source)!
    expect(s().flows.find((f) => f.id === second)?.name).toBe('Cards Copy 2')
  })

  it('refuses a cards flow on a coordination board, which aggregates rather than works', () => {
    s().selectBoard('b-portfolio')
    expect(s().addCardsFlow()).toBeUndefined()
    expect(cardsFlows(s().flows, 'b-portfolio')).toHaveLength(1)
  })

  it('writes and clears a workflow’s optional description', () => {
    const id = s().flows.find((f) => f.boardId === 'b-atlas' && f.kind === 'cards')!.id
    s().setFlowDescription(id, '  From idea to done.  ')
    expect(s().flows.find((f) => f.id === id)?.description).toBe('From idea to done.')

    // The initiatives flow may carry a line too: a description is not a name.
    const initiatives = s().flows.find((f) => f.boardId === 'b-atlas' && f.kind === 'initiatives')!.id
    s().setFlowDescription(initiatives, 'Where the bets live.')
    expect(s().flows.find((f) => f.id === initiatives)?.description).toBe('Where the bets live.')

    // Clearing removes the field rather than storing an empty line.
    s().setFlowDescription(id, '   ')
    expect(s().flows.find((f) => f.id === id)).not.toHaveProperty('description')

    // A flow that is not here changes nothing.
    s().setFlowDescription('nope', 'x')
  })

  it('names a cards flow and a team board’s initiatives flow, refusing an empty name', () => {
    const id = s().addCardsFlow()!
    expect(s().renameFlow(id, '  Support  ')).toBe(true)
    expect(s().flows.find((f) => f.id === id)?.name).toBe('Support')
    expect(s().renameFlow(id, '   ')).toBe(false)
    expect(s().flows.find((f) => f.id === id)?.name).toBe('Support')
    expect(s().renameFlow(flow('b-atlas', 'initiatives'), 'Outcomes')).toBe(true)
    expect(s().flows.find((f) => f.kind === 'initiatives' && f.boardId === 'b-atlas')?.name).toBe('Outcomes')
    // A coordination board's initiatives flow keeps the standard heading.
    const program = s().addBoard('Coordination', 'program')
    const programInitiatives = s().flows.find((f) => f.boardId === program && f.kind === 'initiatives')!.id
    expect(s().renameFlow(programInitiatives, 'Something else')).toBe(false)
  })

  it('gives a workflow a colour and icon, validating both', () => {
    const id = s().flows.find((f) => f.boardId === 'b-atlas' && f.kind === 'cards')!.id
    s().setFlowColor(id, '#f43f5e')
    s().setFlowIcon(id, 'rocket')
    expect(s().flows.find((f) => f.id === id)).toMatchObject({ color: '#f43f5e', icon: 'rocket' })
    s().setFlowColor(id, 'not-a-colour')
    s().setFlowIcon(id, 'not-an-icon')
    expect(s().flows.find((f) => f.id === id)).toMatchObject({ color: '#f43f5e' })
    expect(s().flows.find((f) => f.id === id)?.icon).toBeUndefined()
  })

  it('reorders the cards flows, and leaves the initiatives flow where it is', () => {
    const id = s().addCardsFlow()!
    // Cards, Support, Cards Workflow 2 — one step left puts it between them.
    expect(s().moveFlow(id, -1)).toBe(true)
    expect(cardsFlows(s().flows, 'b-atlas').map((f) => f.name)).toEqual(['Cards', 'Cards Workflow 2', 'Support'])
    expect(s().moveFlow(id, -1)).toBe(true)
    expect(cardsFlows(s().flows, 'b-atlas').map((f) => f.name)).toEqual(['Cards Workflow 2', 'Cards', 'Support'])
    // The order is a clean 0..n-1, so two swaps cannot drift it.
    expect(cardsFlows(s().flows, 'b-atlas').map((f) => f.order)).toEqual([0, 1, 2])
    // The ends are ends, and the initiatives flow is not in the strip at all.
    expect(s().moveFlow(id, -1)).toBe(false)
    expect(s().moveFlow(flow('b-atlas', 'initiatives'), 1)).toBe(false)
  })

  it('removes an empty cards flow with its lanes, and refuses the last and the occupied', () => {
    // The board's own flow holds cards: filing them is a person's decision, not a side effect.
    expect(s().removeFlow(flow('b-atlas'))).toBe(false)
    expect(s().flows.some((f) => f.id === flow('b-atlas'))).toBe(true)

    const id = s().addCardsFlow()!
    expect(s().removeFlow(id)).toBe(true)
    expect(s().flows.some((f) => f.id === id)).toBe(false)
    expect(s().lanes.some((l) => l.flowId === id)).toBe(false)

    // The *first* flow can go too, when it is empty and another remains: a board made from a
    // template starts with empty flows, so this is the ordinary case rather than a corner.
    s().saveBoardAsTemplate('b-atlas', 'Empty copy')
    const template = s().boardTemplates.at(-1)!
    s().addBoard('Empty', undefined, false, template.id)
    const empty = s().boards.at(-1)!
    const first = cardsFlows(s().flows, empty.id)[0]
    expect(empty.id).toBeTruthy()
    expect(s().removeFlow(first.id)).toBe(true)
    expect(cardsFlows(s().flows, empty.id).map((f) => f.name)).not.toContain(first.name)

    // A board always keeps one cards flow, even an empty one.
    s().selectBoard('b-portfolio')
    expect(s().removeFlow(flow('b-portfolio'))).toBe(false)
    // And the initiatives flow is not the team's to remove.
    expect(s().removeFlow(flow('b-atlas', 'initiatives'))).toBe(false)
  })

  it('a board whose new-card cell lived in the flow says again rather than pointing at nothing', () => {
    const id = s().addCardsFlow()!
    const cell = leafLanes(s().lanes, id)[0].id
    s().setBoardDefaultDropLane('b-atlas', cell)
    expect(s().boards.find((b) => b.id === 'b-atlas')?.defaultDropLaneId).toBe(cell)
    expect(s().removeFlow(id)).toBe(true)
    expect(s().boards.find((b) => b.id === 'b-atlas')?.defaultDropLaneId).toBeUndefined()
  })

  it('the default drop cell may name a cell of any flow on the board, never another board’s', () => {
    const support = s().addCardsFlow('Support')!
    const supportCells = leafLanes(s().lanes, support)
    const board = () => s().boards.find((b) => b.id === 'b-atlas')!

    s().setBoardDefaultDropLane('b-atlas', supportCells[1].id)
    expect(defaultDropLane(board(), s().flows, s().lanes, 'b-atlas')?.id).toBe(supportCells[1].id)

    // A cell somebody else's board owns is not this board's answer: it falls back to its first.
    s().setBoardDefaultDropLane('b-atlas', leafLanes(s().lanes, flow('b-nova'))[0].id)
    expect(defaultDropLane(board(), s().flows, s().lanes, 'b-atlas')?.id).toBe(leafLanes(s().lanes, flow('b-atlas'))[0].id)
  })

  it('moves a card from one cards flow to another, and its history names both', () => {
    const support = s().addCardsFlow('Support')!
    const target = leafLanes(s().lanes, support).find((l) => l.stage === 'done')!
    const card = 'st-signup-form'

    expect(s().moveCard(card, 'b-atlas', target.id)).toBe(true)

    // One card, one placement: a move between flows is a move, not a second copy.
    const placements = s().placements.filter((p) => p.itemId === card && p.boardId === 'b-atlas')
    expect(placements).toHaveLength(1)
    expect(placements[0].laneId).toBe(target.id)
    // The target column decides the status, whichever flow it belongs to.
    expect(effectiveStage(s().lanes, placements[0].laneId)).toBe('done')
    expect(s().items.find((i) => i.id === card)?.resolvedAt).toBeDefined()

    // "In Progress → Done" would read as a local move; the note says the card changed trees.
    const note = s().items.find((i) => i.id === card)!.log!.at(-1)!
    expect(note.kind).toBe('moved')
    expect(note.note).toBe('Cards: Dev → Support: Done')
  })

  it('a move within one flow stays in the board’s own words', () => {
    const done = leafLanes(s().lanes, flow('b-atlas')).find((l) => l.stage === 'done')!
    expect(s().moveCard('st-signup-form', 'b-atlas', done.id)).toBe(true)
    const note = s().items.find((i) => i.id === 'st-signup-form')!.log!.at(-1)!
    // No flow names: nothing crossed, and a note that repeated "Cards" on every drag would be
    // noise in a history read for what changed.
    expect(note.note).toBe('Dev → Done')
  })

  it('finishing and filing follow the column, whichever flow it is in', () => {
    const support = s().addCardsFlow('Support')!
    const done = leafLanes(s().lanes, support).find((l) => l.stage === 'done')!
    const committed = leafLanes(s().lanes, support).find((l) => l.stage === 'committed')!

    // Done in the second flow is done: archived as completed, never discarded.
    s().moveCard('st-signup-form', 'b-atlas', done.id)
    s().archiveItem('st-signup-form')
    const finished = s().items.find((i) => i.id === 'st-signup-form')!
    expect(finished.discarded).toBeUndefined()
    expect(finished.log?.at(-1)?.kind).toBe('archived')
    expect(archiveOutcome(finished, graph())).toBe('completed')

    // Committed in the second flow is not done: filed away as cancelled.
    s().moveCard('st-email', 'b-atlas', committed.id)
    s().archiveItem('st-email')
    const open = s().items.find((i) => i.id === 'st-email')!
    expect(open.discarded).toBe(true)
    expect(open.log?.at(-1)?.kind).toBe('cancelled')
    expect(archiveOutcome(open, graph())).toBe('cancelled')
  })

  it('archive done files only the live cards in that flow’s Done column', () => {
    const support = s().addCardsFlow('Support')!
    const supportDone = leafLanes(s().lanes, support).find((l) => l.stage === 'done')!
    const cardsDone = leafLanes(s().lanes, flow('b-atlas')).find((l) => l.stage === 'done')!

    s().moveCard('st-signup-form', 'b-atlas', supportDone.id)
    s().moveCard('st-email', 'b-atlas', cardsDone.id)
    s().moveCard('st-sso', 'b-atlas', cardsDone.id)

    // The action on one flow's Done column leaves the other flow's Done card in place.
    s().archiveDoneInLane(cardsDone.id)
    expect(s().items.find((i) => i.id === 'st-email')?.archived).toBe(true)
    expect(s().items.find((i) => i.id === 'st-sso')?.archived).toBe(true)
    expect(s().items.find((i) => i.id === 'st-signup-form')?.archived ?? false).toBe(false)

    s().archiveDoneInLane(supportDone.id)
    expect(s().items.find((i) => i.id === 'st-signup-form')?.archived).toBe(true)
  })

  it('archive done spans split Done cells and refuses other lanes, discovery and archived boards', () => {
    const done = laneByName('b-atlas', 'Done')
    s().splitLane(done.id, 'columns')
    const cells = childrenOf(s().lanes, done.id)
    s().moveCard('st-email', 'b-atlas', cells[0].id)
    s().moveCard('st-sso', 'b-atlas', cells[1].id)
    // Fold one cell: the action still files the whole column subtree.
    s().toggleCollapse(cells[1].id)
    s().archiveDoneInLane(done.id)
    expect(s().items.find((i) => i.id === 'st-email')?.archived).toBe(true)
    expect(s().items.find((i) => i.id === 'st-sso')?.archived).toBe(true)

    const dev = laneByName('b-atlas', 'Dev')
    s().archiveDoneInLane(dev.id)
    expect(s().items.find((i) => i.id === 'st-signup-form')?.archived ?? false).toBe(false)

    const ideas = s().lanes.find((l) => l.boardId === 'b-atlas' && l.name === 'Ideas')!
    s().addCard({ boardId: 'b-atlas', typeId: NONE_TYPE_ID, laneId: ideas.id, title: 'An option' })
    const option = s().items.at(-1)!
    s().archiveDoneInLane(ideas.id)
    expect(s().items.find((i) => i.id === option.id)?.archived ?? false).toBe(false)

    s().unarchiveItem('st-email')
    s().archiveBoard('b-atlas')
    s().archiveDoneInLane(done.id)
    expect(s().items.find((i) => i.id === 'st-email')?.archived ?? false).toBe(false)
  })

  it('a template carries every cards flow into the board it makes', () => {
    s().addCardsFlow('Escalations')
    s().saveBoardAsTemplate('b-atlas', 'Two flows')
    const template = s().boardTemplates.at(-1)!
    expect(template.flows.map((f) => f.name)).toEqual(['Initiatives', 'Cards', 'Support', 'Escalations'])

    s().addBoard('Copy', undefined, false, template.id)
    const copy = s().boards.at(-1)!
    const made = cardsFlows(s().flows, copy.id)
    expect(made.map((f) => f.name)).toEqual(['Cards', 'Support', 'Escalations'])
    // Each flow arrives with its own four columns, and the initiatives flow is the template's.
    for (const flow of made) {
      expect(topLevelLanes(s().lanes, flow.id).map((l) => l.stage)).toEqual([
        'committed',
        'inProgress',
        'done',
      ])
    }
    expect(topLevelLanes(s().lanes, flow(copy.id, 'initiatives')).map((l) => l.stage)).toEqual([
      'committed',
      'inProgress',
      'done',
    ])
  })

  it('a new template starts as one cards flow and the initiatives flow, named and ordered', () => {
    const id = s().newBoardTemplate('Fresh', 'team')!
    const template = s().boardTemplates.find((t) => t.id === id)!
    expect(template.flows.map((f) => f.kind)).toEqual(['initiatives', 'cards'])
    const cards = template.flows.find((flow) => flow.kind === 'cards')!
    expect(cards).toMatchObject({ kind: 'cards', name: 'Cards', order: 1 })
    expect(template.lanes.filter((l) => l.flowKey === cards.key).map((l) => l.stage)).toEqual([
      'committed',
      'inProgress',
      'done',
    ])
    const initiatives = template.flows.find((flow) => flow.kind === 'initiatives')!
    expect(initiatives).toMatchObject({ kind: 'initiatives', name: 'Initiatives', order: 0 })
    expect(template.lanes.filter((l) => l.flowKey === initiatives.key).map((l) => l.stage)).toEqual([
      'committed',
      'inProgress',
      'done',
    ])
  })

  it('a template changes board type without losing the flow that type reads', () => {
    const id = s().newBoardTemplate('Switchable', 'team')!
    // A program has no cards: its cards flow and card settings go with the board type.
    s().updateBoardTemplate(id, { band: 'program', defaultCardTypeId: 't-bug', wipEnforcement: 'block' })
    let template = s().boardTemplates.find((t) => t.id === id)!
    expect(template.band).toBe('program')
    expect(template.flows.map((f) => f.kind)).toEqual(['initiatives'])
    expect(template.flows.map((f) => f.order)).toEqual([0])
    expect(template.lanes.every((l) => l.flowKey === template.flows[0].key)).toBe(true)
    expect(template.defaultCardTypeId).toBeUndefined()
    expect(template.wipEnforcement).toBeUndefined()

    // Back to a team, and a cards flow is supplied again.
    s().updateBoardTemplate(id, { band: 'team' })
    template = s().boardTemplates.find((t) => t.id === id)!
    expect(template.flows.map((f) => f.kind).sort()).toEqual(['cards', 'initiatives'])
    expect(template.flows.map((f) => f.order)).toEqual([0, 1])

    // A portfolio is not a design, so a template cannot become one.
    s().updateBoardTemplate(id, { band: 'portfolio' })
    expect(s().boardTemplates.find((t) => t.id === id)?.band).toBe('team')
  })

  it('saves an edit as one replacement, with the initiatives flow fixed at the top', () => {
    const id = s().newBoardTemplate('Editable', 'team')!
    const stored = s().boardTemplates.find((t) => t.id === id)!
    const cards = stored.flows.find((flow) => flow.kind === 'cards')!
    const initiatives = stored.flows.find((flow) => flow.kind === 'initiatives')!

    // The editor hands back the whole draft: a stored order with cards first is normalised, and
    // the design's settings land in one write.
    s().replaceBoardTemplate({
      ...stored,
      flows: [cards, initiatives],
      initiativeCategories: [{ id: 'c-bet', name: 'Bet', color: '#0ea5e9' }],
    })
    const saved = s().boardTemplates.find((t) => t.id === id)!
    expect(saved.flows.map((flow) => flow.kind)).toEqual(['initiatives', 'cards'])
    expect(saved.flows.map((flow) => flow.order)).toEqual([0, 1])
    expect(saved.initiativeCategories?.map((c) => c.name)).toEqual(['Bet'])

    // A portfolio has no design of its own, so a save cannot turn a template into one.
    s().replaceBoardTemplate({ ...saved, band: 'portfolio' })
    expect(s().boardTemplates.find((t) => t.id === id)?.band).toBe('team')
  })

  it('is edit-mode work: Cancel takes the flow away with it', () => {
    s().beginEdit()
    const id = s().addCardsFlow()!
    expect(s().flows.some((f) => f.id === id)).toBe(true)
    s().cancelEdit()
    expect(s().flows.some((f) => f.id === id)).toBe(false)
  })
})

describe('initiative rank within a cell', () => {
  beforeEach(() => resetToFixture())

  it('moveInitiativeToIndex reorders within the cell, rewriting the ranks', () => {
    // Two backlog initiatives in one cell: init-explore and init-platform share a cell on
    // b-portfolio, in the order the fixture placed them.
    const cellId = s().placements.find((p) => p.itemId === 'init-platform' && p.boardId === 'b-portfolio')!.laneId
    const order = () => placementsInOrder(s().placements, cellId).map((p) => p.itemId)
    expect(order()).toEqual(['init-explore', 'init-onboarding', 'init-platform'])
    s().moveInitiativeToIndex('init-explore', 'b-portfolio', cellId, 1)
    expect(order()).toEqual(['init-onboarding', 'init-explore', 'init-platform'])
    s().moveInitiativeToIndex('init-explore', 'b-portfolio', cellId, 0)
    expect(order()).toEqual(['init-explore', 'init-onboarding', 'init-platform'])
    // The rewrite is dense: the ranks are 0..n-1, not the old numbers with a gap.
    expect(s().placements.filter((p) => p.laneId === cellId).map((p) => p.rank ?? 0).sort((a, b) => a - b)).toEqual([0, 1, 2])
  })

  it('another section\u2019s cell and a container are refused', () => {
    // init-efficiency has work below it (init-delivery, sitting in Not Started), so its section
    // is derived and Done is another section entirely. A childless initiative is its own leaf and
    // *may* cross — that carve-out has its own test.
    const doneCell = topLevelLanes(s().lanes, flow('b-delivery', 'initiatives')).find((l) => l.stage === 'done')!.id
    expect(descendants('init-efficiency', graph()).length).toBeGreaterThan(0)
    expect(rollupOf('init-efficiency', graph()).bucket).toBe('committed')
    const before = JSON.stringify(s().placements)
    s().moveInitiativeToIndex('init-efficiency', 'b-delivery', doneCell, 0)
    expect(JSON.stringify(s().placements)).toBe(before)
  })
})

describe('saved filters', () => {
  beforeEach(() => resetToFixture())

  it('saves the active set, replaces the live filters on apply, and clears without residue', () => {
    s().setFilters({ blocked: true, text: ' onboarding ', minCreatedDays: 14 })
    s().saveFilter('Blocked onboarding')
    const saved = s().savedFilters[0]
    // The name is trimmed, the text query normalised on the way in.
    expect(saved.name).toBe('Blocked onboarding')
    expect(saved.filters.blocked).toBe(true)
    expect(saved.filters.text).toBe('onboarding')
    expect(saved.filters.minCreatedDays).toBe(14)
    // Editing the live filters must never write into the past.
    s().setFilters({ overdue: true })
    expect(saved.filters.overdue).toBe(false)

    s().clearFilters()
    expect(s().savedFilters).toHaveLength(1)
    s().applySavedFilter(saved.id)
    const f = s().filters
    expect(f.blocked).toBe(true)
    expect(f.text).toBe('onboarding')
    expect(f.minCreatedDays).toBe(14)
    // A full replacement, not a merge: the overdue toggle that came after saving is gone.
    expect(f.overdue).toBe(false)
    expect(f.priorities).toEqual([])
    expect(hasActiveFilters(f)).toBe(true)
    // Clearing after applying lands on the empty set — no residue of either source.
    s().clearFilters()
    expect(s().filters).toEqual(NO_FILTERS)
    // Deleting the active saved filter clears the filters it was standing for.
    s().applySavedFilter(saved.id)
    s().removeSavedFilter(saved.id)
    expect(s().savedFilters).toHaveLength(0)
    expect(s().filters).toEqual(NO_FILTERS)

    // Deleting an inactive saved filter leaves the active filters alone.
    s().setFilters({ blocked: true })
    s().saveFilter('Blocked here')
    s().setFilters({ overdue: true })
    const inactive = s().savedFilters.find((entry) => entry.name === 'Blocked here')!
    s().removeSavedFilter(inactive.id)
    expect(s().savedFilters).toHaveLength(0)
    expect(s().filters.blocked).toBe(true)
    expect(s().filters.overdue).toBe(true)
  })

  it('clears Search filters and query only when the deleted saved filter is active', () => {
    s().clearFilters()
    s().openBoardSearch('signup')
    s().setFilters({ typeIds: ['t-bug'] })
    s().saveFilter('Signup bugs', 'signup')
    const active = s().savedFilters.find((entry) => entry.name === 'Signup bugs')!
    s().removeSavedFilter(active.id)
    expect(s().savedFilters).toHaveLength(0)
    expect(s().filters).toEqual(NO_FILTERS)
    expect(s().boardSearch).toBe('')

    s().setFilters({ typeIds: ['t-bug'] })
    s().setBoardSearch('billing')
    s().saveFilter('Billing bugs', 'billing')
    const inactive = s().savedFilters.find((entry) => entry.name === 'Billing bugs')!
    s().setBoardSearch('invoice')
    s().removeSavedFilter(inactive.id)
    expect(s().savedFilters).toHaveLength(0)
    expect(s().filters.typeIds).toEqual(['t-bug'])
    expect(s().boardSearch).toBe('invoice')
  })

  it('keeps a Search text override in a saved filter, including text-only sets', () => {
    s().clearFilters()
    s().saveFilter('Words', '  gateway  ')
    expect(s().savedFilters).toHaveLength(1)
    expect(s().savedFilters[0].filters.text).toBe('gateway')
    expect(s().savedFilters[0].filters.typeIds).toEqual([])
    s().setFilters({ blocked: true })
    s().saveFilter('Blocked only', '')
    const blocked = s().savedFilters.find((entry) => entry.name === 'Blocked only')
    expect(blocked?.filters.text).toBeUndefined()
    expect(blocked?.filters.blocked).toBe(true)
  })

  it('updates a saved filter in place with the active filters and text, and refuses an empty update', () => {
    s().clearFilters()
    s().setFilters({ blocked: true, text: 'old' })
    s().saveFilter('Editable')
    const saved = s().savedFilters.find((entry) => entry.name === 'Editable')!
    const original = { id: saved.id, boardId: saved.boardId }
    s().setFilters({ blocked: false, overdue: true })
    s().updateSavedFilter(saved.id, '  gateway  ')
    const updated = s().savedFilters.find((entry) => entry.id === saved.id)!
    expect(updated.name).toBe('Editable')
    expect(updated.id).toBe(original.id)
    expect(updated.boardId).toBe(original.boardId)
    expect(updated.filters).toMatchObject({ blocked: false, overdue: true, text: 'gateway' })
    expect(s().savedFilters).toHaveLength(1)

    const before = JSON.stringify(s().savedFilters)
    s().clearFilters()
    s().updateSavedFilter(saved.id)
    expect(JSON.stringify(s().savedFilters)).toBe(before)
  })

  it('refuses an unnamed set and an unnamed empty set', () => {
    s().saveFilter('   ')
    expect(s().savedFilters).toHaveLength(0)
    s().saveFilter('Not yet narrowed')
    // An empty set is "show everything" — nothing worth a name.
    expect(s().savedFilters).toHaveLength(0)
    s().setFilters({ unassigned: true })
    s().saveFilter('Ownerless')
    expect(s().savedFilters).toHaveLength(1)
    // An unknown id is a silent no-op, not a crash.
    const before = JSON.stringify(s().filters)
    expect(() => s().applySavedFilter('nope')).not.toThrow()
    expect(JSON.stringify(s().filters)).toBe(before)
  })

  it('migratePersisted backfills the saved-filter collection for pre-bump state', () => {
    const slice = persistedSlice(s()) as Record<string, unknown>
    expect(slice.savedFilters).toEqual([])
    // States from before v28 carry no collection at all; the migration outfit them with
    // the empty one rather than reading undefined.
    const pre = { ...slice }
    delete pre.savedFilters
    const out = migratePersisted(pre, 27) as Record<string, unknown>
    expect(out.savedFilters).toEqual([])
  })
})

describe('saved views and board view options', () => {
  beforeEach(() => resetToFixture())

  const setLayout = (
    detail: 'mini' | 'compact' | 'summary' | 'full',
    sort: 'manual' | 'priority' | 'due' | 'updated' | 'created' | 'title',
    grouping: 'none' | 'priority' | 'type',
    density: 'comfortable' | 'compact',
    filterDisplay: 'dim' | 'hide',
  ) => {
    s().setBoardDetail('b-atlas', detail)
    s().setBoardSort('b-atlas', sort)
    s().setBoardGrouping('b-atlas', grouping)
    s().setBoardDensity('b-atlas', density)
    s().setFilterDisplay(filterDisplay)
  }

  it('saves and restores the board reading choices with the filters', () => {
    s().selectBoard('b-atlas')
    setLayout('summary', 'priority', 'type', 'compact', 'hide')
    s().setFilters({ blocked: true })
    s().saveFilter('Compact blockers')
    const saved = s().savedFilters[0]
    expect(saved).toMatchObject({
      name: 'Compact blockers',
      boardId: 'b-atlas',
      detail: 'summary',
      sort: 'priority',
      grouping: 'type',
      density: 'compact',
      filterDisplay: 'hide',
    })

    // Return to every default, then applying the view adopts all of it.
    setLayout('full', 'manual', 'none', 'comfortable', 'dim')
    s().clearFilters()
    s().applySavedFilter(saved.id)
    expect(s().boardDetail['b-atlas']).toBe('summary')
    expect(s().boardSort['b-atlas']).toBe('priority')
    expect(s().boardGrouping['b-atlas']).toBe('type')
    expect(s().boardDensity['b-atlas']).toBe('compact')
    expect(s().filterDisplay).toBe('hide')
    expect(s().filters.blocked).toBe(true)

    // Updating replaces the stored choices with the live ones, keeping the name.
    s().setBoardSort('b-atlas', 'title')
    s().setBoardDensity('b-atlas', 'comfortable')
    s().setFilterDisplay('dim')
    s().setFilters({ overdue: true })
    s().updateSavedFilter(saved.id)
    const updated = s().savedFilters[0]
    expect(updated).toMatchObject({
      id: saved.id,
      name: 'Compact blockers',
      detail: 'summary',
      sort: 'title',
      grouping: 'type',
      density: 'comfortable',
      filterDisplay: 'dim',
    })
    expect(updated.filters.overdue).toBe(true)
  })

  it('removes a saved view as active only when its layout also matches', () => {
    s().selectBoard('b-atlas')
    setLayout('mini', 'due', 'priority', 'compact', 'hide')
    s().setFilters({ blocked: true })
    s().saveFilter('Due blockers')
    const saved = s().savedFilters[0]
    expect(saved.boardId).toBe('b-atlas')

    // The filters still match, but a different layout means the named view is not active.
    s().setBoardSort('b-atlas', 'title')
    s().removeSavedFilter(saved.id)
    expect(s().savedFilters).toHaveLength(0)
    expect(s().filters.blocked).toBe(true)

    // When both filters and layout match, deleting clears the filters it stood for.
    s().setFilters({ overdue: true })
    s().saveFilter('Overdue view')
    const active = s().savedFilters[0]
    expect(s().filters.overdue).toBe(true)
    s().removeSavedFilter(active.id)
    expect(s().savedFilters).toHaveLength(0)
    expect(s().filters.overdue).toBe(false)
  })

  it('adopts a shared snapshot whole, clearing filters the snapshot omits', () => {
    s().selectBoard('b-atlas')
    s().setFilters({ blocked: true, initiativeId: 'init-signup', minAgeDays: 7 })
    const snapshot: ViewSnapshot = {
      filters: { ...NO_FILTERS, overdue: true, priorities: ['high'] },
      detail: 'mini',
      sort: 'due',
      grouping: 'priority',
      density: 'compact',
      filterDisplay: 'hide',
    }
    s().applyViewSnapshot(snapshot)
    expect(s().filters).toEqual({ ...NO_FILTERS, overdue: true, priorities: ['high'] })
    expect(s().filters.initiativeId).toBeUndefined()
    expect(s().filters.minAgeDays).toBeUndefined()
    expect(s().boardDetail['b-atlas']).toBe('mini')
    expect(s().boardSort['b-atlas']).toBe('due')
    expect(s().boardGrouping['b-atlas']).toBe('priority')
    expect(s().boardDensity['b-atlas']).toBe('compact')
    expect(s().filterDisplay).toBe('hide')
    // A snapshot of the defaults removes the per-board entries rather than storing defaults.
    s().applyViewSnapshot({
      filters: NO_FILTERS,
      detail: 'full',
      sort: 'manual',
      grouping: 'none',
      density: 'comfortable',
      filterDisplay: 'dim',
    })
    expect(s().boardDetail['b-atlas']).toBeUndefined()
    expect(s().boardSort['b-atlas']).toBeUndefined()
    expect(s().boardGrouping['b-atlas']).toBeUndefined()
    expect(s().boardDensity['b-atlas']).toBeUndefined()
  })

  it('moves a shared snapshot’s text into the Search query', () => {
    s().selectBoard('b-atlas')
    s().openBoardSearch('old')
    s().setFilters({ blocked: true })
    s().applyViewSnapshot({
      filters: { ...NO_FILTERS, text: '  gateway  ', priorities: ['urgent'] },
      detail: 'summary',
      sort: 'priority',
      grouping: 'type',
      density: 'compact',
      filterDisplay: 'hide',
    })
    expect(s().boardSearch).toBe('gateway')
    expect(s().filters.text).toBeUndefined()
    expect(s().filters.priorities).toEqual(['urgent'])
    expect(s().filters.blocked).toBe(false)
    expect(s().boardDetail['b-atlas']).toBe('summary')
    expect(s().boardSort['b-atlas']).toBe('priority')
  })

  it('migrates the v47 view maps and sanitises stored saved views', () => {
    const oldFilter = { id: 'old', name: 'Old', filters: NO_FILTERS }
    const migrated = migrateState({
      boardDetail: { 'b-atlas': 'summary', bad: 'huge' },
      boardSort: { 'b-atlas': 'priority', bad: 'random' },
      boardGrouping: { 'b-atlas': 'type', bad: 'tag' },
      boardDensity: { 'b-atlas': 'compact', bad: 'spacious' },
      savedFilters: [
        oldFilter,
        {
          id: 'new',
          name: 'New',
          boardId: 'b-atlas',
          filters: NO_FILTERS,
          detail: 'mini',
          sort: 'due',
          grouping: 'priority',
          density: 'compact',
          filterDisplay: 'blur',
        },
      ],
    }) as Record<string, unknown>
    expect(migrated.boardDetail).toEqual({ 'b-atlas': 'summary' })
    expect(migrated.boardSort).toEqual({ 'b-atlas': 'priority' })
    expect(migrated.boardGrouping).toEqual({ 'b-atlas': 'type' })
    expect(migrated.boardDensity).toEqual({ 'b-atlas': 'compact' })
    const saved = migrated.savedFilters as SavedFilter[]
    expect(saved[0]).toEqual(oldFilter)
    expect(saved[0].detail).toBeUndefined()
    expect(saved[1]).toMatchObject({
      id: 'new',
      detail: 'mini',
      sort: 'due',
      grouping: 'priority',
      density: 'compact',
    })
    expect(saved[1].filterDisplay).toBeUndefined()

    // Old state with no maps gains empty maps, and persisted round-trips keep them.
    const empty = migrateState({}) as Record<string, unknown>
    expect(empty.boardSort).toEqual({})
    expect(empty.boardGrouping).toEqual({})
    expect(empty.boardDensity).toEqual({})
  })
})

describe('one side panel at a time', () => {
  beforeEach(() => resetToFixture())

  it('the filters and an open card take the same drawer', () => {
    s().openItem('st-email')
    s().toggleFilters()
    expect(s().showFilters).toBe(true)
    expect(s().selectedItemId).toBeNull()
  })
})

describe('board description', () => {
  beforeEach(() => resetToFixture())

  it('edits in place and duplicates carry it across', () => {
    s().setBoardDescription('b-atlas', 'Where Atlas lands its work.')
    expect(s().boards.find((b) => b.id === 'b-atlas')!.description).toBe('Where Atlas lands its work.')
    s().renameBoard('b-atlas', 'Atlas')
    expect(s().boards.find((b) => b.id === 'b-atlas')!.description).toBe('Where Atlas lands its work.')
  })

  it('migratePersisted backfills a missing description and preserves an existing one', () => {
    const slice = persistedSlice(s()) as Record<string, unknown>
    const stripped = [...((slice.boards as Record<string, unknown>[]) ?? [])]
    delete stripped[0].description
    // A pre-bump state carries boards without the field at all; the migration outfits
    // each with the empty string, which board settings can fill in.
    const out = migratePersisted({ ...slice, boards: stripped }, 28) as { boards: { description: string }[] }
    expect(out.boards[0].description).toBe('')
    // And one already written keeps its own words.
    const kept = { ...slice }
    ;(kept.boards as Record<string, unknown>[])[1].description = 'our own words go here'
    const out2 = migratePersisted(kept, 28) as { boards: { description: string }[] }
    expect(out2.boards[1].description).toBe('our own words go here')
  })
})

describe('workspace import', () => {
  beforeEach(() => resetToFixture())

  /** The current workspace as an export would write it. */
  const exportOf = () => ({ app: 'kanbantoolkit', exportedAt: '2026-10-16T09:00:00.000Z', version: PERSIST_VERSION, state: { ...persistedSlice(s()) } })

  it('the exported file restores exactly what it carried, and what a file omits starts empty', () => {
    const backup = exportOf()
    // The state drifts away from the backup.
    s().renameBoard('b-atlas', 'Renamed Atlas')
    s().addCard({ boardId: 'b-atlas', typeId: s().issueTypes[0].id, laneId: laneByName('b-atlas', 'Done').id, title: 'Stray' })
    expect(s().boards.find((b) => b.id === 'b-atlas')!.name).toBe('Renamed Atlas')

    s().importWorkspace(backup.state, backup.version)
    // The backup's data comes back untouched...
    expect(s().boards.find((b) => b.id === 'b-atlas')!.name).toBe('Team Atlas')
    expect(s().items.some((i) => i.title === 'Stray')).toBe(false)
    // ...and the shape agrees with what was exported.
    const restored = persistedSlice(s())
    expect(JSON.stringify(restored.boards)).toBe(JSON.stringify(backup.state.boards))
    expect(JSON.stringify(restored.items)).toBe(JSON.stringify(backup.state.items))

    // An entity the file does not mention starts empty rather than keeping the old state.
    // (Users are the one exception a migrate may re-derive from item assignees.)
    const headless = { ...backup.state }
    delete headless.objectives
    s().importWorkspace(headless as Record<string, unknown>, backup.version)
    expect(s().objectives).toEqual([])
  })

  it('imports a minimal file, winning a usable board, and lands on a real board', () => {
    s().importWorkspace(
      {
        boards: [{ id: 'bx', name: 'Imported', band: 'team', description: '' }],
        lanes: [],
        items: [{ id: 'ix', title: 'One card', typeId: 't-story', createdAt: 0 }],
        placements: [{ id: 'px', boardId: 'bx', itemId: 'ix', laneId: 'lx' }],
        issueTypes: [{ id: 't-story', name: 'User Story', color: '#6366f1' }],
      },
      PERSIST_VERSION,
    )
    expect(s().boards.map((b) => b.id)).toEqual(['bx'])
    // A board the file names in boardId wins; a dangling one does not strand the app.
    expect(s().boardId).toBe('bx')
    expect(s().selectedItemId).toBeNull()
    expect(s().editMode).toBe(false)
    // Whatever surface the import was started from keeps showing, including views the old
    // preservation list forgot (Admin, Work map, Planning, Flow, Discovery, Search).
    const imported = {
      boards: [{ id: 'bx', name: 'Imported again', band: 'team', description: '' }],
      lanes: [],
      items: [],
      placements: [],
      issueTypes: [],
    }
    for (const view of ['boards', 'today', 'files', 'admin', 'dashboard', 'timeline', 'archive', 'planning', 'flow', 'workmap', 'discovery', 'end-to-end', 'search'] as const) {
      s().setView(view)
      s().importWorkspace(imported, PERSIST_VERSION)
      expect(viewOf(s()), `the ${view} view survives an account refresh`).toBe(view)
    }
  })

  it('restores the vocabulary a migrated file lost, including the Initiative type', () => {
    // A migration adds Sub-task and Epic to an empty list, so "empty" is no longer the test. The
    // workspace still needs the Initiative type or its New initiative button can make nothing.
    s().importWorkspace(
      {
        boards: [{ id: 'bx', name: 'Imported', band: 'team', description: '' }],
        lanes: [],
        items: [],
        placements: [],
        issueTypes: [
          { id: 't-epic', name: 'Epic', color: '#8b5cf6' },
          { id: 't-subtask', name: 'Sub-task', color: '#94a3b8' },
        ],
      },
      PERSIST_VERSION,
    )
    const names = s().issueTypes.map((type) => type.name)
    expect(names).toEqual(expect.arrayContaining(['Initiative', 'User Story', 'Epic', 'None', 'Sub-task']))
    expect(names.filter((name) => name === 'Epic')).toHaveLength(1)
  })

  it('lands on the imported workspace\'s own board when it exists there', () => {
    s().importWorkspace(
      {
        boardId: 'bz',
        boards: [
          { id: 'by', name: 'First', band: 'team', description: '' },
          { id: 'bz', name: 'Second', band: 'team', description: '' },
        ],
        lanes: [],
        items: [],
        placements: [],
        issueTypes: [],
      },
      PERSIST_VERSION,
    )
    expect(s().boardId).toBe('bz')
  })

  it('an import of an older shape migrates through the same backfills a reload would', () => {
    // A v15-era shape: boards without descriptions (the backfills run unconditionally,
    // exactly as an on-load rehydrate does).
    const legacy = {
      boards: [{ id: 'b-og', name: 'Old Shape', band: 'team' }],
      lanes: [],
      items: [],
      placements: [],
      issueTypes: [],
    }
    s().importWorkspace(legacy, PERSIST_VERSION)
    expect(s().boards[0].description).toBe('')
  })
})

describe('a change on its way to the server', () => {
  const realFetch = globalThis.fetch

  beforeEach(() => {
    resetToFixture()
    useSync.getState().clear()
  })

  afterEach(() => {
    stopLive()
    vi.stubGlobal('fetch', realFetch)
    useAuth.setState({ providers: [], user: null, dev: false, loaded: false })
    useSync.getState().clear()
  })

  const signedIn = () =>
    useAuth.setState({
      providers: [],
      user: { id: 'u-ada', name: 'Ada', email: 'ada@example.com', role: 'admin' },
      dev: false,
      loaded: true,
    })

  it('is applied before it is sent, and carries the revision it was based on', async () => {
    const before = s().items[0]
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ item: { ...before, rev: (before.rev ?? 0) + 1 } }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    signedIn()

    s().setItemFields(before.id, { title: 'Sent' })
    // Optimistic: the edit is in the store before anything answers.
    expect(s().items.find((item) => item.id === before.id)?.title).toBe('Sent')

    // The live feed polls too, so only the writes are counted here.
    const writes = () =>
      (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>).filter(([url]) => url.includes('/items/'))
    await vi.waitFor(() => expect(writes()).toHaveLength(1))
    const [url, init] = writes()[0]
    expect(url).toBe(`/api/workspace/items/${before.id}`)
    expect(JSON.parse(init.body as string)).toMatchObject({ baseRev: before.rev ?? 0 })
  })

  it('keeps the words, and offers the server\'s card, when the workspace has moved past the change', async () => {
    const before = s().items[0]
    const theirs = { ...before, rev: (before.rev ?? 0) + 5, title: 'Theirs' }
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'moved past', item: theirs }), { status: 409 })))
    signedIn()

    s().setItemFields(before.id, { title: 'Mine' })
    await vi.waitFor(() => expect(useSync.getState().refusals[before.id]).toBeTruthy())

    // What was typed stays on screen; the server's version is offered, never imposed.
    expect(s().items.find((item) => item.id === before.id)?.title).toBe('Mine')
    const refusal = useSync.getState().refusals[before.id]
    expect(refusal.reason).toBe('changed')
    expect(refusal.server?.title).toBe('Theirs')
  })

  it('sends nothing more for a card whose write was refused', async () => {
    const before = s().items[0]
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'moved past', item: before }), { status: 409 })))
    signedIn()

    s().setItemFields(before.id, { title: 'First' })
    await vi.waitFor(() => expect(useSync.getState().refusals[before.id]).toBeTruthy())

    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    s().setItemFields(before.id, { title: 'Then more' })
    await new Promise((resolve) => setTimeout(resolve, 20))

    // Frozen until the person deals with it: no further request leaves this tab for that card.
    expect((fetchMock.mock.calls as unknown as Array<[string]>).filter(([url]) => url.includes('/items/'))).toHaveLength(0)
    expect(s().items.find((item) => item.id === before.id)?.title).toBe('Then more')
  })

  it('sends nothing when nobody is signed in', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    s().setItemFields(s().items[0].id, { title: 'Local only' })
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('a change that cannot be sent yet', () => {
  const data = new Map<string, string>()
  const original = globalThis.localStorage
  const realFetch = globalThis.fetch

  beforeEach(() => {
    resetToFixture()
    data.clear()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value)
      },
      removeItem: (key: string) => {
        data.delete(key)
      },
    })
    queue.clear()
    useSync.getState().clear()
  })

  afterEach(() => {
    stopLive()
    vi.stubGlobal('localStorage', original)
    vi.stubGlobal('fetch', realFetch)
    useAuth.setState({ providers: [], user: null, dev: false, loaded: false })
    queue.clear()
    useSync.getState().clear()
  })

  const signedIn = () =>
    useAuth.setState({
      providers: [],
      user: { id: 'u-ada', name: 'Ada', email: 'ada@example.com', role: 'admin' },
      dev: false,
      loaded: true,
    })

  const offline = () =>
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('offline')
    }))

  it('holds an accepted change, and says how many are waiting', async () => {
    offline()
    signedIn()

    s().setItemFields(s().items[0].id, { title: 'Written on a train' })
    await vi.waitFor(() => expect(useSync.getState().waiting).toBe(1))

    expect(queue.all()[0].item.title).toBe('Written on a train')
    // The change is in the workspace too, so the person keeps working.
    expect(s().items[0].title).toBe('Written on a train')
  })

  it('counts an item write in flight, so the design sync can wait for it', async () => {
    signedIn()
    let release!: (value: Response) => void
    const inFlight = new Promise<Response>((resolve) => {
      release = resolve
    })
    vi.stubGlobal('fetch', vi.fn(() => inFlight))

    const item = s().items[0]
    s().setItemFields(item.id, { title: 'In flight' })
    await vi.waitFor(() => expect(useSync.getState().pending).toBe(1))

    release(new Response(JSON.stringify({ item: { ...item, rev: (item.rev ?? 0) + 1, title: 'In flight' } }), { status: 200 }))
    await vi.waitFor(() => expect(useSync.getState().pending).toBe(0))
  })

  it('sends what was held in the order it was made, each with the revision it was based on', async () => {
    offline()
    signedIn()
    const before = s().items[0]

    s().setItemFields(before.id, { title: 'First' })
    s().setItemFields(before.id, { title: 'Second' })
    await vi.waitFor(() => expect(queue.size()).toBe(2))

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ item: { ...before, rev: (before.rev ?? 0) + 2, title: 'Second' } }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)
    await flushQueue()

    const sent = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>).map((call) =>
      JSON.parse(call[1].body as string),
    )
    expect(sent.map((body) => body.item.title)).toEqual(['First', 'Second'])
    expect(sent[1].baseRev).toBe(sent[0].baseRev + 1)
    expect(queue.size()).toBe(0)
    expect(useSync.getState().waiting).toBe(0)
  })

  it('drops a held change the server refuses, rather than retrying it for ever', async () => {
    offline()
    signedIn()
    s().setItemFields(s().items[0].id, { title: 'Refused later' })
    await vi.waitFor(() => expect(queue.size()).toBe(1))

    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'moved past', item: null }), { status: 409 })))
    await flushQueue()

    expect(queue.size()).toBe(0)
    expect(Object.keys(useSync.getState().refusals)).toHaveLength(1)
  })

  it('stops at a connection that is still down, so the order is never rearranged around a gap', async () => {
    offline()
    signedIn()
    s().setItemFields(s().items[0].id, { title: 'A' })
    s().setItemFields(s().items[0].id, { title: 'B' })
    await vi.waitFor(() => expect(queue.size()).toBe(2))

    await flushQueue()
    expect(queue.size()).toBe(2)
    expect(useSync.getState().unreachable).toBe(true)
  })
})

describe('a change made elsewhere', () => {
  const realFetch = globalThis.fetch

  beforeEach(() => {
    resetToFixture()
  })

  afterEach(() => {
    stopLive()
    vi.stubGlobal('fetch', realFetch)
    useAuth.setState({ providers: [], user: null, dev: false, loaded: false })
  })

  const signedIn = () => {
    const user = { id: 'u-ada', name: 'Ada', email: 'ada@example.com', role: 'admin' }
    useAuth.setState({ providers: [], user, dev: false, loaded: true })
    return user
  }

  const serve = (item: Item) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ changes: [{ id: 1, rev: item.rev, item }], cursor: 1 }), { status: 200 })),
    )

  it('is adopted when it is newer than what this tab has', async () => {
    const before = s().items[0]
    const elsewhere = { ...before, rev: (before.rev ?? 0) + 4, title: 'Changed on another device' }
    serve(elsewhere)
    signedIn()

    await poll()
    expect(s().items.find((item) => item.id === before.id)?.title).toBe('Changed on another device')
  })

  it('is ignored when it is the revision this tab already has — an echo is not news', async () => {
    const before = s().items[0]
    const same = { ...before, rev: 2 }
    useStore.setState({ items: s().items.map((item) => (item.id === before.id ? same : item)) })
    serve(same)
    signedIn()

    const snapshot = s().items
    await poll()
    // Nothing changed, not even a new array: writing back what was just received is what makes two
    // tabs answer each other for ever.
    expect(s().items).toBe(snapshot)
  })
})

describe('the history migration', () => {
  it('keeps one copy of each entry, in the order a page read is merged into', () => {
    const migrated = migrateState({
      boards: [],
      items: [
        {
          id: 'i-1',
          title: 'One',
          typeId: 't-card',
          createdAt: 1,
          log: [
            { id: 'b', at: 2, kind: 'noted', note: 'twice' },
            { id: 'a', at: 1, kind: 'created' },
            { id: 'b', at: 2, kind: 'noted', note: 'written again' },
          ],
        },
        { id: 'i-2', title: 'Two', typeId: 't-card', createdAt: 1 },
      ],
    }) as { items: Array<{ id: string; log?: Array<{ id: string; note?: string }> }> }

    expect(migrated.items[0].log?.map((entry) => entry.id)).toEqual(['a', 'b'])
    expect(migrated.items[0].log?.[1].note).toBe('written again')
    expect(migrated.items[1].log).toBeUndefined()
  })
})

describe('the home’s shortcuts', () => {
  beforeEach(() => {
    resetToFixture()
    useStore.setState({ favouriteBoardIds: [], recentBoards: [] })
  })

  it('keeps a board on the home, once, and takes it off again', () => {
    s().toggleFavouriteBoard('b-atlas')
    expect(s().favouriteBoardIds).toEqual(['b-atlas'])
    // Pressing again is the way off; it never adds a second copy.
    s().toggleFavouriteBoard('b-nova')
    s().toggleFavouriteBoard('b-atlas')
    expect(s().favouriteBoardIds).toEqual(['b-nova'])

    // A board that is not here is not a shortcut.
    s().toggleFavouriteBoard('b-gone')
    expect(s().favouriteBoardIds).toEqual(['b-nova'])
  })

  it('records a board when it opens, once, newest first', () => {
    s().selectBoard('b-nova')
    s().selectBoard('b-atlas')
    s().selectBoard('b-nova')
    expect(s().recentBoards.map((visit) => visit.boardId)).toEqual(['b-nova', 'b-atlas'])
  })

  it('does not record a visit for an id that is not a board', () => {
    s().selectBoard('b-gone')
    expect(s().recentBoards).toEqual([])
  })

  it('forgets a board that is deleted, without waiting for a reload', () => {
    s().toggleFavouriteBoard('b-nova')
    s().selectBoard('b-nova')
    s().removeBoard('b-nova')
    expect(s().favouriteBoardIds).toEqual([])
    expect(s().recentBoards).toEqual([])
  })

  it('migrates old state to empty lists and drops ids that are not boards', () => {
    const migrated = migrateState({
      boards: [
        { id: 'b-1', name: 'One', band: 'team', description: '' },
        { id: 'b-2', name: 'Two', band: 'team', description: '' },
      ],
      favouriteBoardIds: ['b-1', 'gone', 'b-1'],
      recentBoards: [
        { boardId: 'b-1', at: 1 },
        { boardId: 'gone', at: 5 },
        { boardId: 'b-1', at: 3 },
        { boardId: 'b-2', at: 2 },
      ],
    }) as { favouriteBoardIds: string[]; recentBoards: Array<{ boardId: string; at: number }> }
    expect(migrated.favouriteBoardIds).toEqual(['b-1'])
    // The latest visit to one board is the one that counts.
    expect(migrated.recentBoards).toEqual([
      { boardId: 'b-1', at: 3 },
      { boardId: 'b-2', at: 2 },
    ])

    const fresh = migrateState({ boards: [] }) as { favouriteBoardIds: string[]; recentBoards: unknown[] }
    expect(fresh.favouriteBoardIds).toEqual([])
    expect(fresh.recentBoards).toEqual([])
  })

  it('keeps this browser’s shortcuts through a server workspace, pruned to its boards', () => {
    s().toggleFavouriteBoard('b-atlas')
    s().toggleFavouriteBoard('b-nova')
    s().selectBoard('b-nova')

    // A server workspace names only the boards it has, and carries no shortcuts of its own.
    s().importWorkspace(
      {
        boards: [{ id: 'b-atlas', name: 'Team Atlas', band: 'team', description: '' }],
        lanes: [],
        items: [],
        placements: [],
        issueTypes: [],
      },
      PERSIST_VERSION,
    )
    expect(s().favouriteBoardIds).toEqual(['b-atlas'])
    // The recent board is not in the adopted workspace, so it is not a door to nothing.
    expect(s().recentBoards).toEqual([])
  })

  it('restores the shortcuts a file carries, which is the one time they are replaced', () => {
    s().toggleFavouriteBoard('b-nova')
    const file = {
      ...persistedSlice(s()),
      favouriteBoardIds: ['b-atlas'],
      recentBoards: [{ boardId: 'b-atlas', at: 1 }],
    }
    s().importWorkspace(file as Record<string, unknown>, PERSIST_VERSION)
    expect(s().favouriteBoardIds).toEqual(['b-atlas'])
    expect(s().recentBoards).toEqual([{ boardId: 'b-atlas', at: 1 }])
  })
})

describe('watching, and the demo inbox', () => {
  beforeEach(() => {
    resetToFixture()
    useStore.setState({
      meUserId: 'u-mb',
      watchedItemIds: [],
      watchStartedAt: {},
      inboxReadAt: 0,
      inboxRows: [],
      inboxUnread: 0,
    })
  })

  it('subscribes the creator, and nobody else by default', () => {
    const lane = leafLanes(s().lanes, flow('b-atlas')).find((l) => l.stage === 'committed')!
    s().addCard({ boardId: 'b-atlas', typeId: 't-story', laneId: lane.id, title: 'A watched card' })
    const card = s().items.find((item) => item.title === 'A watched card')!

    expect(s().watchedItemIds).toContain(card.id)
    // Watching is in the drawer and the menu too, and it is one act either way.
    s().setWatching(card.id, false)
    expect(s().watchedItemIds).not.toContain(card.id)
    s().setWatching(card.id, true)
    expect(s().watchedItemIds).toContain(card.id)
  })

  it('subscribes a person when they are assigned or when they write a note', () => {
    // Assigning somebody else is their subscription, not this browser's.
    s().addAssignee('st-email', 'u-rk')
    expect(s().watchedItemIds).not.toContain('st-email')
    // Being assigned yourself is the moment you care.
    s().addAssignee('st-email', 'u-mb')
    expect(s().watchedItemIds).toContain('st-email')

    s().setWatching('st-email', false)
    s().addLogNote('st-email', 'Deployed to staging.')
    expect(s().watchedItemIds).toContain('st-email')
  })

  it('starts a watch now, so the card’s earlier history is not in the inbox', () => {
    // st-email has a history from before this moment.
    s().setWatching('st-email', true)
    s().recomputeInbox()
    expect(s().inboxRows.filter((row) => row.itemId === 'st-email')).toEqual([])
    expect(s().watchStartedAt['st-email']).toBeGreaterThan(0)

    s().setUser('u-rk')
    s().addLogNote('st-email', 'A note written after the watch.')
    s().setUser('u-mb')
    s().recomputeInbox()
    const rows = s().inboxRows.filter((row) => row.itemId === 'st-email')
    expect(rows.map((row) => row.type)).toEqual(['item.noted'])
  })

  it('reads the watched items’ histories as an inbox, and mark-all-read moves the cursor', () => {
    s().setWatching('st-email', true)
    s().setUser('u-rk')
    s().addLogNote('st-email', 'A note worth seeing.')
    s().setUser('u-mb')
    s().recomputeInbox()

    const row = s().inboxRows.find((entry) => entry.type === 'item.noted')
    expect(row).toMatchObject({ itemId: 'st-email', read: false })
    expect(s().inboxUnread).toBeGreaterThan(0)

    s().markInboxReadLocally()
    expect(s().inboxUnread).toBe(0)
    expect(s().inboxRows.every((entry) => entry.read)).toBe(true)
    expect(s().inboxReadAt).toBeGreaterThan(0)

    // An unconnected item's history is not this person's inbox.
    s().setWatching('st-email', false)
    s().recomputeInbox()
    expect(s().inboxRows.some((entry) => entry.itemId === 'st-email')).toBe(false)
  })

  it('keeps the list this browser watches, and replaces it with an account’s answer', () => {
    s().replaceWatches(['st-email', 'st-email', 3 as unknown as string])
    expect(s().watchedItemIds).toEqual(['st-email'])
  })

  it('keeps the demo person’s own updates and direct notices out of their inbox', () => {
    s().selectBoard('b-atlas')
    s().setWatching('st-email', true)
    s().addLogNote('st-email', 'A note I wrote to myself, @Maya Blake', ['u-mb'])
    s().addAssignee('st-email', 'u-mb')
    s().setItemFields('st-email', { assignees: [] })
    s().recomputeInbox()
    expect(s().inboxRows).toEqual([])
    expect(s().inboxUnread).toBe(0)

    // Somebody else's note is news, and mentions of this person are still addressed directly.
    s().setUser('u-rk')
    s().addLogNote('st-email', 'Please review, @Maya Blake', ['u-mb'])
    s().setUser('u-mb')
    s().recomputeInbox()
    expect(s().inboxRows.find((row) => row.type === 'item.noted')).toMatchObject({
      direct: 'mentioned',
    })
  })

  it('addresses demo mention and assignment notices to the named person without a watch', () => {
    s().selectBoard('b-atlas')

    // Comment mention.
    s().addLogNote('st-email', 'Please review, @Riley Kim', ['u-rk'])
    s().replaceWatches([])
    s().setUser('u-rk')
    s().recomputeInbox()
    expect(s().inboxRows.find((row) => row.type === 'item.noted')).toMatchObject({
      itemId: 'st-email',
      direct: 'mentioned',
    })

    // Assignment and removal.
    s().setUser('u-mb')
    s().addAssignee('st-email', 'u-rk')
    expect(s().items.find((item) => item.id === 'st-email')?.log?.at(-1)).toMatchObject({
      kind: 'edited',
      assigneesAdded: ['u-rk'],
    })
    s().setUser('u-rk')
    s().recomputeInbox()
    expect(s().inboxRows.find((row) => row.direct === 'assigned')).toMatchObject({
      type: 'item.updated',
      itemId: 'st-email',
    })

    s().setUser('u-mb')
    s().setItemFields('st-email', { assignees: [] })
    expect(s().items.find((item) => item.id === 'st-email')?.log?.at(-1)).toMatchObject({
      assigneesRemoved: ['u-rk'],
    })
    s().setUser('u-rk')
    s().recomputeInbox()
    expect(s().inboxRows.find((row) => row.direct === 'removed')).toMatchObject({
      type: 'item.updated',
      itemId: 'st-email',
    })

    // Description tag: logged once when the field is left, and read as a description mention.
    s().setUser('u-mb')
    s().setItemFields('st-email', { description: 'Ask [Riley Kim](user:u-rk) to check.' })
    s().logTextEdit('st-email', 'description', '')
    expect(s().items.find((item) => item.id === 'st-email')?.log?.at(-1)).toMatchObject({
      kind: 'edited',
      mentionsAdded: ['u-rk'],
    })
    s().setUser('u-rk')
    s().recomputeInbox()
    expect(s().inboxRows.find((row) => row.type === 'item.mentioned' && row.direct === 'mentioned')).toMatchObject({
      itemId: 'st-email',
    })
  })
})

describe('the board detail dial', () => {
  beforeEach(() => resetToFixture())

  it('remembers a level per board, and Full is the absence of a choice', () => {
    s().setBoardDetail('b-atlas', 'summary')
    s().setBoardDetail('b-nova', 'mini')
    expect(s().boardDetail).toEqual({ 'b-atlas': 'summary', 'b-nova': 'mini' })

    // The boards are independent: choosing one does not change the other.
    expect(s().boardDetail['b-atlas']).toBe('summary')
    expect(s().boardDetail['b-nova']).toBe('mini')

    // Full is the default, so it is stored as no entry rather than as a word with no effect.
    s().setBoardDetail('b-atlas', 'full')
    expect(s().boardDetail).toEqual({ 'b-nova': 'mini' })
  })

  it('refuses a level this build does not draw, and migrates old state to Full', () => {
    s().setBoardDetail('b-atlas', 'tiny' as never)
    expect(s().boardDetail).toEqual({})

    const migrated = migrateState({
      boardDetail: { 'b-atlas': 'mini', 'b-nova': 'tiny' },
    })
    expect(migrated.boardDetail).toEqual({ 'b-atlas': 'mini' })

    // Old state has no map at all; every board then reads Full.
    expect(migrateState({}).boardDetail).toEqual({})
  })
})

describe('the connections lens', () => {
  beforeEach(() => resetToFixture())

  it('is off by default, per board, and toggles without touching the work', () => {
    expect(s().connectionsOn['b-atlas']).toBeUndefined()
    const before = s().items
    s().setBoardConnections('b-atlas', true)
    expect(s().connectionsOn).toEqual({ 'b-atlas': true })
    expect(s().items).toBe(before)

    s().setBoardConnections('b-nova', true)
    expect(s().connectionsOn).toEqual({ 'b-atlas': true, 'b-nova': true })

    s().setBoardConnections('b-atlas', false)
    expect(s().connectionsOn).toEqual({ 'b-nova': true })

    // Loading a board is a fresh reading: no lens carries over from the last visit.
    s().selectBoard('b-atlas')
    expect(s().connectionsOn).toEqual({})
  })
})

describe('a change that does not touch the workspace', () => {
  it('does not count as a persistence change', () => {
    const first = persistedSlice(s())
    expect(persistedEqual(first, persistedSlice(s()))).toBe(true)
    expect(persistedEqual(first, { ...first, boardId: 'another-board' })).toBe(false)
    expect(persistedEqual(first, { ...first, items: [] })).toBe(false)
  })
})
