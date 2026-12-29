import { describe, expect, it } from 'vitest'
import { commitOption, commitTargets, type CommitContext, type CommitSlice } from './commit'
import type { Board, BoardFlow, IssueType, Item, Lane, Placement } from './types'

const TEAM = 'b-team'
const PROGRAM = 'b-program'
const F_DISC = 'f-disc'
const F_CARDS = 'f-cards'
const F_CARDS_2 = 'f-cards-2'
const F_INIT = 'f-init'
const F_INIT_PROGRAM = 'f-init-program'

const types: IssueType[] = [
  { id: 't-story', name: 'User Story', color: '#0ea5e9' },
  { id: 't-bug', name: 'Bug', color: '#f43f5e' },
  { id: 't-initiative', name: 'Initiative', color: '#6366f1' },
  { id: 't-none', name: 'None', color: '#64748b' },
]

const lane = (id: string, flowId: string, stage: Lane['stage'], parentId: string | null, order: number, boardId = TEAM): Lane => ({
  id,
  boardId,
  parentId,
  order,
  name: id,
  flowId,
  ...(parentId ? {} : { orientation: 'columns' as const }),
  ...(stage ? { stage } : {}),
})

const flow = (id: string, kind: BoardFlow['kind'], boardId: string, name: string, order = 0): BoardFlow => ({
  id,
  boardId,
  kind,
  name,
  order,
})

function build(over: Partial<CommitSlice> = {}): CommitSlice {
  const boards: Board[] = [
    { id: TEAM, name: 'Team', band: 'team', description: '' },
    { id: PROGRAM, name: 'Program', band: 'program', description: '' },
  ]
  const flows: BoardFlow[] = [
    flow(F_DISC, 'discovery', TEAM, 'Discovery', -1),
    flow(F_CARDS, 'cards', TEAM, 'Cards', 0),
    flow(F_CARDS_2, 'cards', TEAM, 'Support', 1),
    flow(F_INIT, 'initiatives', TEAM, 'Initiatives', 0),
    flow('f-program-disc', 'discovery', PROGRAM, 'Discovery', -1),
    flow(F_INIT_PROGRAM, 'initiatives', PROGRAM, 'Initiatives', 0),
  ]
  const lanes: Lane[] = [
    lane('disc-root', F_DISC, undefined, null, 0),
    lane('ideas', F_DISC, 'ideas', 'disc-root', 0),
    lane('explore', F_DISC, 'explore', 'disc-root', 1),
    lane('ready', F_DISC, 'readyToCommit', 'disc-root', 2),
    lane('ready-split', F_DISC, undefined, 'ready', 0),
    lane('cards-root', F_CARDS, undefined, null, 0),
    lane('cards-committed', F_CARDS, 'committed', 'cards-root', 0),
    lane('cards-progress', F_CARDS, 'inProgress', 'cards-root', 1),
    lane('cards-done', F_CARDS, 'done', 'cards-root', 2),
    lane('support-root', F_CARDS_2, undefined, null, 0),
    lane('support-committed', F_CARDS_2, 'committed', 'support-root', 0),
    lane('support-progress', F_CARDS_2, 'inProgress', 'support-root', 1),
    lane('support-done', F_CARDS_2, 'done', 'support-root', 2),
    lane('init-root', F_INIT, undefined, null, 0),
    lane('init-committed', F_INIT, 'committed', 'init-root', 0),
    lane('init-progress', F_INIT, 'inProgress', 'init-root', 1),
    lane('init-done', F_INIT, 'done', 'init-root', 2),
    lane('pdisc-root', 'f-program-disc', undefined, null, 0, PROGRAM),
    lane('pideas', 'f-program-disc', 'ideas', 'pdisc-root', 0, PROGRAM),
    lane('pexplore', 'f-program-disc', 'explore', 'pdisc-root', 1, PROGRAM),
    lane('pready', 'f-program-disc', 'readyToCommit', 'pdisc-root', 2, PROGRAM),
    lane('pinit-root', F_INIT_PROGRAM, undefined, null, 0, PROGRAM),
    lane('pinit-committed', F_INIT_PROGRAM, 'committed', 'pinit-root', 0, PROGRAM),
    lane('pinit-progress', F_INIT_PROGRAM, 'inProgress', 'pinit-root', 1, PROGRAM),
    lane('pinit-done', F_INIT_PROGRAM, 'done', 'pinit-root', 2, PROGRAM),
  ]
  const items: Item[] = [
    {
      id: 'opt',
      title: 'An option',
      typeId: 't-bug',
      createdAt: 1,
      log: [{ id: 'l-created', at: 1, kind: 'created' }],
    },
    {
      id: 'program-opt',
      title: 'Program option',
      typeId: 't-none',
      createdAt: 1,
      log: [{ id: 'l-created-2', at: 1, kind: 'created' }],
    },
  ]
  const placements: Placement[] = [
    { id: 'p-opt', boardId: TEAM, itemId: 'opt', laneId: 'ready', rank: 0 },
    { id: 'p-program-opt', boardId: PROGRAM, itemId: 'program-opt', laneId: 'pready', rank: 0 },
  ]
  return { items, boards, placements, lanes, flows, issueTypes: types, ...over }
}

let seq = 0
const context: CommitContext = { at: 5_000, by: 'u-ada', id: () => `e-${++seq}` }

describe('commit targets', () => {
  it('offers every own delivery flow on a team board and only initiatives on a program', () => {
    const slice = build()
    expect(commitTargets(slice.flows, slice.boards[0]).map((f) => f.id)).toEqual([F_INIT, F_CARDS, F_CARDS_2])
    expect(commitTargets(slice.flows, slice.boards[1]).map((f) => f.id)).toEqual([F_INIT_PROGRAM])
    expect(commitTargets(slice.flows, { ...slice.boards[0], band: 'portfolio' })).toEqual([])
  })
})

describe('committing a discovery option', () => {
  it('commits a task-sized option directly into a Cards flow, keeping its type and one placement', () => {
    const slice = build()
    const outcome = commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: F_CARDS }, context)
    expect(outcome.kind).toBe('committed')
    if (outcome.kind !== 'committed') return

    expect(outcome.item.id).toBe('opt')
    expect(outcome.item.typeId).toBe('t-bug')
    expect(outcome.item.typeId).not.toBe('t-initiative')
    expect(outcome.placement.id).toBe('p-opt')
    expect(outcome.placement.boardId).toBe(TEAM)
    expect(outcome.placement.laneId).toBe('cards-committed')
    expect(outcome.placement.laneEnteredAt).toBe(context.at)
    expect(outcome.toLaneId).toBe('cards-committed')
    expect(outcome.fromLaneId).toBe('ready')
    expect(outcome.targetFlow.id).toBe(F_CARDS)
    expect(outcome.oldTypeName).toBeUndefined()

    const moved = outcome.item.log?.at(-1)
    expect(moved).toMatchObject({
      kind: 'moved',
      fromLaneId: 'ready',
      toLaneId: 'cards-committed',
      fromStage: 'readyToCommit',
      toStage: 'committed',
      at: context.at,
      by: 'u-ada',
    })
    expect(moved?.note).toContain('Discovery')
    expect(moved?.note).toContain('Cards')
    expect(outcome.item.log?.some((entry) => entry.kind === 'edited')).toBe(false)
  })

  it('commits an outcome to Initiatives as the reserved type, logs the old type and lands in Committed', () => {
    const slice = build()
    const outcome = commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: F_INIT }, context)
    expect(outcome.kind).toBe('committed')
    if (outcome.kind !== 'committed') return

    expect(outcome.item.typeId).toBe('t-initiative')
    expect(outcome.oldTypeName).toBe('Bug')
    expect(outcome.placement.id).toBe('p-opt')
    expect(outcome.placement.laneId).toBe('init-committed')
    expect(outcome.item.log?.some((entry) => entry.kind === 'edited' && entry.note === 'Converted from a card (was Bug)')).toBe(true)
    expect(outcome.item.log?.at(-1)).toMatchObject({
      kind: 'moved',
      fromStage: 'readyToCommit',
      toStage: 'committed',
      toLaneId: 'init-committed',
    })
  })

  it('defaults to the one destination on a Program board without a picker target', () => {
    const slice = build()
    const outcome = commitOption(slice, { itemId: 'program-opt', boardId: PROGRAM }, context)
    expect(outcome.kind).toBe('committed')
    if (outcome.kind !== 'committed') return
    expect(outcome.targetFlow.id).toBe(F_INIT_PROGRAM)
    expect(outcome.placement.laneId).toBe('pinit-committed')
    expect(outcome.oldTypeName).toBe('None')
    expect(outcome.item.typeId).toBe('t-initiative')
  })

  it('refuses an option that is not in Ready to commit and changes nothing', () => {
    const slice = build()
    slice.placements = slice.placements.map((p) => (p.itemId === 'opt' ? { ...p, laneId: 'explore' } : p))
    const before = JSON.stringify(slice)
    const outcome = commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: F_CARDS }, context)
    expect(outcome).toMatchObject({ kind: 'refused', refusal: { code: 'not_ready' } })
    expect(JSON.stringify(slice)).toBe(before)
  })

  it('refuses a target from another board or one that is not a delivery flow', () => {
    const slice = build()
    expect(
      commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: 'f-program-disc' }, context),
    ).toMatchObject({ kind: 'refused', refusal: { code: 'no_target' } })
    expect(
      commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: F_INIT_PROGRAM }, context),
    ).toMatchObject({ kind: 'refused', refusal: { code: 'no_target' } })
    expect(commitOption(slice, { itemId: 'opt', boardId: TEAM }, context)).toMatchObject({
      kind: 'refused',
      refusal: { code: 'no_target' },
    })
  })

  it('refuses while a Ready to commit exit criterion is unticked, including inherited criteria', () => {
    const slice = build()
    slice.lanes = slice.lanes.map((entry) =>
      entry.id === 'ready'
        ? { ...entry, exitCriteria: [{ id: 'c1', text: 'Ready' }] }
        : entry,
    )
    slice.placements = slice.placements.map((p) => (p.itemId === 'opt' ? { ...p, laneId: 'ready-split' } : p))
    const outcome = commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: F_CARDS }, context)
    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'exit_criteria_open', details: { laneId: 'ready-split', remaining: 1 } },
    })
    expect(slice.placements.find((p) => p.id === 'p-opt')?.laneId).toBe('ready-split')
  })

  it('applies a block WIP policy on the target Cards flow and refuses before writing', () => {
    const slice = build()
    slice.boards = slice.boards.map((b) => (b.id === TEAM ? { ...b, wipEnforcement: 'block' } : b))
    slice.lanes = slice.lanes.map((entry) => (entry.id === 'cards-committed' ? { ...entry, wipLimit: 1 } : entry))
    slice.items.push({ id: 'already', title: 'Already there', typeId: 't-story', createdAt: 1 })
    slice.placements.push({ id: 'p-already', boardId: TEAM, itemId: 'already', laneId: 'cards-committed', rank: 0 })

    const outcome = commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: F_CARDS }, context)
    expect(outcome).toMatchObject({ kind: 'refused', refusal: { code: 'wip_blocked' } })
    expect(slice.placements.find((p) => p.id === 'p-opt')?.laneId).toBe('ready')
    expect(slice.items.find((i) => i.id === 'opt')?.typeId).toBe('t-bug')
  })

  it('holds a justify WIP move until a reason is supplied, then stamps it and commits', () => {
    const slice = build()
    slice.boards = slice.boards.map((b) => (b.id === TEAM ? { ...b, wipEnforcement: 'justify' } : b))
    slice.lanes = slice.lanes.map((entry) => (entry.id === 'cards-committed' ? { ...entry, wipLimit: 1 } : entry))
    slice.items.push({ id: 'already', title: 'Already there', typeId: 't-story', createdAt: 1 })
    slice.placements.push({ id: 'p-already', boardId: TEAM, itemId: 'already', laneId: 'cards-committed', rank: 0 })

    const held = commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: F_CARDS }, context)
    expect(held).toMatchObject({ kind: 'held', code: 'wip_justify', laneId: 'cards-committed' })
    expect(slice.placements.find((p) => p.id === 'p-opt')?.laneId).toBe('ready')

    const done = commitOption(
      slice,
      { itemId: 'opt', boardId: TEAM, targetFlowId: F_CARDS, reason: 'Expedited by the PO' },
      context,
    )
    expect(done.kind).toBe('committed')
    if (done.kind !== 'committed') return
    expect(done.justified).toBe(true)
    expect(done.item.lastMoveReason).toBe('Expedited by the PO')
    expect(done.item.log?.some((entry) => entry.kind === 'limit' && entry.note === 'Expedited by the PO')).toBe(true)
    expect(done.placement.laneId).toBe('cards-committed')
  })

  it('keeps an Initiatives destination warning-only for WIP, land it and convert normally', () => {
    const slice = build()
    slice.boards = slice.boards.map((b) => (b.id === TEAM ? { ...b, wipEnforcement: 'block' } : b))
    slice.lanes = slice.lanes.map((entry) => (entry.id === 'init-committed' ? { ...entry, wipLimit: 1 } : entry))
    slice.items.push({ id: 'already', title: 'Already there', typeId: 't-initiative', createdAt: 1 })
    slice.placements.push({ id: 'p-already', boardId: TEAM, itemId: 'already', laneId: 'init-committed', rank: 0 })

    const outcome = commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: F_INIT }, context)
    expect(outcome.kind).toBe('committed')
    if (outcome.kind !== 'committed') return
    expect(outcome.placement.laneId).toBe('init-committed')
    expect(outcome.item.typeId).toBe('t-initiative')
  })

  it('refuses work already in delivery and an archived option', () => {
    const slice = build()
    const placed = commitOption(slice, { itemId: 'opt', boardId: TEAM, targetFlowId: F_CARDS }, context)
    expect(placed.kind).toBe('committed')
    if (placed.kind !== 'committed') return
    const next = {
      ...slice,
      items: slice.items.map((i) => (i.id === 'opt' ? placed.item : i)),
      placements: slice.placements.map((p) => (p.id === placed.placement.id ? placed.placement : p)),
    }
    expect(commitOption(next, { itemId: 'opt', boardId: TEAM, targetFlowId: F_INIT }, context)).toMatchObject({
      kind: 'refused',
      refusal: { code: 'wrong_workflow' },
    })

    const archived = build()
    archived.items = archived.items.map((i) => (i.id === 'opt' ? { ...i, archived: true, archivedAt: 10 } : i))
    expect(commitOption(archived, { itemId: 'opt', boardId: TEAM, targetFlowId: F_CARDS }, context)).toMatchObject({
      kind: 'refused',
      refusal: { code: 'wrong_workflow' },
    })
  })
})
