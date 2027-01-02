import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFixture } from './domain/fixture'
import { archiveOutcome, isComplete } from './domain/derive'
import { cardsFlows, discoveryFlow, initiativesFlow } from './domain/flows'
import { childrenOf, effectiveStage, leafLanes, topLevelLanes } from './domain/lanes'
import { cardTypes, NONE_TYPE_ID } from './domain/board'
import { commitTargets } from './domain/commit'
import { migrateState, useStore } from './store'
import type { Board, BoardFlow, Item, Lane, Placement, Stage, TemplateLane } from './domain/types'

vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })

const s = () => useStore.getState()

const resetToFixture = () => {
  s().resetDemo()
  useStore.setState({ ...createFixture() })
}

const laneOf = (boardId: string, kind: 'discovery' | 'cards' | 'initiatives', name: string) => {
  const flow = s().flows.find((candidate) => candidate.boardId === boardId && candidate.kind === kind)!
  const lane = s().lanes.find((candidate) => candidate.flowId === flow.id && candidate.name === name)
  if (!lane) throw new Error(`no ${kind} lane ${name} on ${boardId}`)
  return lane
}

const addOption = (boardId = 'b-atlas', laneName = 'Ideas') => {
  const lane = laneOf(boardId, 'discovery', laneName)
  s().addCard({ boardId, typeId: NONE_TYPE_ID, laneId: lane.id, title: 'Discovery option' })
  return s().items[s().items.length - 1].id
}

const moveOption = (itemId: string, boardId: string, stageName: string) => {
  const lane = laneOf(boardId, 'discovery', stageName)
  expect(s().moveCard(itemId, boardId, lane.id)).toBe(true)
}

describe('discovery flow and board ownership', () => {
  beforeEach(() => resetToFixture())

  it('gives new and duplicated Team and Program boards one discovery flow and leaves Portfolio without one', () => {
    s().addBoard('New team', 'team', false)
    const team = s().boards.at(-1)!
    const teamDiscovery = discoveryFlow(s().flows, team.id)!
    expect(teamDiscovery).toBeDefined()
    expect(topLevelLanes(s().lanes, teamDiscovery.id).map((lane) => lane.name)).toEqual(['Ideas', 'Explore', 'Ready to commit'])
    expect(topLevelLanes(s().lanes, teamDiscovery.id).map((lane) => lane.stage)).toEqual(['ideas', 'explore', 'readyToCommit'])

    s().addBoard('New program', 'program', false)
    const program = s().boards.at(-1)!
    expect(discoveryFlow(s().flows, program.id)).toBeDefined()

    s().addBoard('New portfolio', 'portfolio', false)
    const portfolio = s().boards.at(-1)!
    expect(discoveryFlow(s().flows, portfolio.id)).toBeUndefined()

    s().duplicateBoard('b-atlas')
    const copy = s().boards.at(-1)!
    expect(s().flows.filter((flow) => flow.boardId === copy.id && flow.kind === 'discovery')).toHaveLength(1)
    expect(s().flows.some((flow) => flow.boardId === copy.id && flow.kind === 'discovery')).toBe(true)
  })

  it('captures no discovery flow in a template and gives the board made from it a fresh one', () => {
    s().saveBoardAsTemplate('b-atlas', 'Team design')
    const template = s().boardTemplates.at(-1)!
    expect(template.flows.some((flow) => flow.kind === 'discovery')).toBe(false)

    s().addBoard('From template', undefined, false, template.id)
    const created = s().boards.at(-1)!
    expect(discoveryFlow(s().flows, created.id)).toBeDefined()
  })

  it('creates every discovery option as None and allows it to stay None through Ready to commit', () => {
    const id = addOption()
    const lane = s().lanes.find((entry) => entry.id === s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')!.laneId)!
    expect(lane.name).toBe('Ideas')
    expect(s().items.find((item) => item.id === id)?.typeId).toBe(NONE_TYPE_ID)
    expect(cardTypes(s().issueTypes).some((type) => type.name === 'Initiative')).toBe(false)

    moveOption(id, 'b-atlas', 'Explore')
    moveOption(id, 'b-atlas', 'Ready to commit')
    const ready = laneOf('b-atlas', 'discovery', 'Ready to commit')
    expect(s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')?.laneId).toBe(ready.id)
    expect(s().items.find((item) => item.id === id)?.typeId).toBe(NONE_TYPE_ID)
    expect(effectiveStage(s().lanes, ready.id)).toBe('readyToCommit')
  })
})

describe('discovery options have no parent', () => {
  beforeEach(() => resetToFixture())

  it('refuses setting, removing and bulk-rolling a parent of a discovery option', () => {
    const optionId = addOption()
    const parentOf = (id: string) =>
      s().edges.find((edge) => edge.kind === 'decomposition' && edge.to === id)?.from
    expect(parentOf(optionId)).toBeUndefined()

    s().setParent(optionId, 'init-signup')
    expect(parentOf(optionId)).toBeUndefined()
    // A legacy decomposition edge is readable history, but cannot be removed while in discovery.
    useStore.setState((state) => ({
      edges: [...state.edges, { id: 'e-legacy-discovery-parent', kind: 'decomposition' as const, from: 'init-signup', to: optionId }],
    }))
    s().setParent(optionId, null)
    expect(parentOf(optionId)).toBe('init-signup')
    expect(s().setParents([optionId], 'init-billing')).toBe(false)
    expect(parentOf(optionId)).toBe('init-signup')
  })

  it('refuses to create a child card with a parent in a discovery cell', () => {
    const ideas = laneOf('b-atlas', 'discovery', 'Ideas')
    const count = s().items.length
    s().addCard({ boardId: 'b-atlas', typeId: NONE_TYPE_ID, laneId: ideas.id, title: 'Nested option', parentId: 'init-signup' })
    expect(s().items).toHaveLength(count)
    expect(s().edges.some((edge) => edge.kind === 'decomposition' && edge.to === 'nested')).toBe(false)
  })
})

describe('commitment through the store', () => {
  beforeEach(() => resetToFixture())

  it('commits to a Cards flow keeping the item, its type and one placement', () => {
    const id = addOption()
    moveOption(id, 'b-atlas', 'Ready to commit')
    const placementBefore = s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')!
    const target = cardsFlows(s().flows, 'b-atlas')[0]
    expect(s().commitOption(id, 'b-atlas', target.id)).toMatchObject({ kind: 'committed', targetFlow: { id: target.id } })

    const placements = s().placements.filter((p) => p.itemId === id && p.boardId === 'b-atlas')
    expect(placements).toHaveLength(1)
    expect(placements[0].id).toBe(placementBefore.id)
    expect(placements[0].laneId).toBe(leafLanes(s().lanes, target.id).find((l) => l.stage === 'committed')!.id)
    expect(s().items.find((item) => item.id === id)?.typeId).toBe(NONE_TYPE_ID)
    expect(s().items.find((item) => item.id === id)?.log?.at(-1)).toMatchObject({
      kind: 'moved',
      fromStage: 'readyToCommit',
      toStage: 'committed',
    })
  })

  it('commits to Initiatives as the reserved type and names the old type in history', () => {
    const id = addOption()
    s().setItemFields(id, { typeId: 't-bug' })
    moveOption(id, 'b-atlas', 'Ready to commit')
    const target = initiativesFlow(s().flows, 'b-atlas')!
    expect(s().commitOption(id, 'b-atlas', target.id).kind).toBe('committed')

    const item = s().items.find((entry) => entry.id === id)!
    expect(item.typeId).toBe('t-initiative')
    expect(item.log?.some((entry) => entry.kind === 'edited' && entry.note === 'Converted from a card (was Bug)')).toBe(true)
    const placement = s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')!
    expect(effectiveStage(s().lanes, placement.laneId)).toBe('committed')
    expect(s().flows.find((flow) => flow.id === s().lanes.find((lane) => lane.id === placement.laneId)!.flowId)?.kind).toBe('initiatives')
  })

  it('commits on a Program board through its one Initiatives route with no target supplied', () => {
    const boardId = 'b-portfolio'
    const id = addOption(boardId)
    moveOption(id, boardId, 'Ready to commit')
    const board = s().boards.find((entry) => entry.id === boardId)!
    expect(commitTargets(s().flows, board).map((flow) => flow.kind)).toEqual(['initiatives'])
    expect(s().commitOption(id, boardId).kind).toBe('committed')
    expect(s().items.find((item) => item.id === id)?.typeId).toBe('t-initiative')
  })

  it('asks for a reason when the target Cards flow enforces justify WIP, and then lands with it', () => {
    const id = addOption()
    moveOption(id, 'b-atlas', 'Ready to commit')
    const target = cardsFlows(s().flows, 'b-atlas')[0]
    const committed = leafLanes(s().lanes, target.id).find((lane) => lane.stage === 'committed')!
    s().setLaneWip(committed.id, 1)
    s().setBoardWipEnforcement('b-atlas', 'justify')

    expect(s().commitOption(id, 'b-atlas', target.id)).toMatchObject({ kind: 'held', code: 'wip_justify' })
    expect(s().commitPick).toMatchObject({ itemId: id, targetFlowId: target.id, held: { laneId: committed.id } })
    expect(s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')!.laneId).not.toBe(committed.id)

    expect(s().commitOption(id, 'b-atlas', target.id, 'PO approved')).toMatchObject({ kind: 'committed', justified: true })
    expect(s().commitPick).toBeNull()
    expect(s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')!.laneId).toBe(committed.id)
    expect(s().items.find((item) => item.id === id)?.lastMoveReason).toBe('PO approved')
  })

  it('refuses a direct move across the commitment boundary in either direction', () => {
    const deliveryCard = 'st-email'
    const ideas = laneOf('b-atlas', 'discovery', 'Ideas')
    expect(s().moveCard(deliveryCard, 'b-atlas', ideas.id)).toBe(false)
    expect(s().placements.find((p) => p.itemId === deliveryCard && p.boardId === 'b-atlas')?.laneId).not.toBe(ideas.id)

    const id = addOption()
    const committed = laneOf('b-atlas', 'cards', 'Committed')
    expect(s().moveCard(id, 'b-atlas', committed.id)).toBe(false)
    expect(s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')?.laneId).toBe(ideas.id)
  })

  it('commits several ready options together and clears the selection', () => {
    const first = addOption()
    const second = addOption()
    moveOption(first, 'b-atlas', 'Ready to commit')
    moveOption(second, 'b-atlas', 'Ready to commit')
    s().toggleMultiSelect(first)
    s().toggleMultiSelect(second)
    const target = cardsFlows(s().flows, 'b-atlas')[0]
    const committedLane = leafLanes(s().lanes, target.id).find((lane) => lane.stage === 'committed')!.id

    expect(s().commitOptions([first, second], 'b-atlas', target.id)).toMatchObject({
      kind: 'committed',
      itemIds: [first, second],
    })
    for (const id of [first, second]) {
      expect(s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')?.laneId).toBe(committedLane)
      expect(s().items.find((item) => item.id === id)?.log?.at(-1)).toMatchObject({
        kind: 'moved',
        fromStage: 'readyToCommit',
        toStage: 'committed',
      })
    }
    expect(s().multiSelect).toEqual([])
  })

  it('refuses a bulk send when any option is not Ready to commit and changes nothing', () => {
    const ready = addOption()
    const stillIdeas = addOption()
    moveOption(ready, 'b-atlas', 'Ready to commit')
    const target = cardsFlows(s().flows, 'b-atlas')[0]
    const before = JSON.stringify(s().placements)

    expect(s().commitOptions([ready, stillIdeas], 'b-atlas', target.id)).toMatchObject({
      kind: 'refused',
      itemId: stillIdeas,
    })
    expect(JSON.stringify(s().placements)).toBe(before)
    expect(s().items.find((item) => item.id === ready)?.log?.some((entry) => entry.kind === 'moved' && entry.toStage === 'committed')).toBe(false)
  })

  it('keeps a discovery option on its board rather than moving it to another board', () => {
    const id = addOption()
    s().moveCardsToBoard([id], 'b-nova', 'b-atlas')
    expect(s().placements.some((p) => p.itemId === id && p.boardId === 'b-nova')).toBe(false)
    expect(s().placements.some((p) => p.itemId === id && p.boardId === 'b-atlas')).toBe(true)
  })
})

describe('archive and restore for discovery options', () => {
  beforeEach(() => resetToFixture())

  it('files an option from Explore as Discarded, keeps its placement and restores it unchanged', () => {
    const id = addOption()
    s().moveCard(id, 'b-atlas', laneOf('b-atlas', 'discovery', 'Explore').id)
    const placement = s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')!
    expect(isComplete(id, s())).toBe(false)

    s().archiveItem(id, 'Not worth pursuing')
    const archived = s().items.find((item) => item.id === id)!
    expect(archived.archived).toBe(true)
    expect(archived.discarded).toBe(true)
    expect(archived.log?.at(-1)).toMatchObject({ kind: 'discarded', note: 'Not worth pursuing' })
    expect(archiveOutcome(archived, s())).toBe('discarded')
    expect(s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')).toEqual(placement)

    s().unarchiveItem(id)
    const restored = s().items.find((item) => item.id === id)!
    expect(restored.archived).toBe(false)
    expect(restored.discarded).toBeUndefined()
    expect(restored.log?.at(-1)?.kind).toBe('unarchived')
    expect(s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')?.laneId).toBe(placement.laneId)
  })

  it('always files a discovery option as discarded, even if its rollup reads done', () => {
    const id = addOption()
    const child: Item = { id: 'disc-done-child', title: 'Done child', typeId: NONE_TYPE_ID, createdAt: 1 }
    const done = laneOf('b-atlas', 'cards', 'Done')
    useStore.setState({
      items: [...s().items, child],
      edges: [...s().edges, { id: 'e-disc-done-child', kind: 'decomposition', from: id, to: child.id }],
      placements: [...s().placements, { id: 'pl-disc-done-child', boardId: 'b-atlas', itemId: child.id, laneId: done.id }],
    })
    expect(isComplete(id, s())).toBe(true)
    s().archiveItem(id, 'Abandoned in discovery')
    const archived = s().items.find((item) => item.id === id)!
    expect(archived.archived).toBe(true)
    expect(archived.discarded).toBe(true)
    expect(archived.log?.at(-1)).toMatchObject({ kind: 'discarded', note: 'Abandoned in discovery' })
    expect(archiveOutcome(archived, s())).toBe('discarded')
  })

  it('restores a discarded option to the first cell of its stage when its old cell was removed', () => {
    const id = addOption()
    const ready = laneOf('b-atlas', 'discovery', 'Ready to commit')
    s().splitLane(ready.id, 'columns')
    const [first, second] = childrenOf(s().lanes, ready.id)
    s().moveCard(id, 'b-atlas', second.id)
    s().archiveItem(id)
    // Simulate an archived cell removed by a redesign.
    useStore.setState({ lanes: s().lanes.filter((lane) => lane.id !== second.id) })

    s().unarchiveItem(id)
    const placement = s().placements.find((p) => p.itemId === id && p.boardId === 'b-atlas')!
    expect(placement.laneId).toBe(first.id)
    expect(effectiveStage(s().lanes, placement.laneId)).toBe('readyToCommit')
  })

  it('never archives a discovery option from the Done-column action', () => {
    const id = addOption()
    s().setItemFields(id, { resolvedAt: Date.now() - 30 * 86_400_000 })
    s().archiveDoneInLane(laneOf('b-atlas', 'discovery', 'Ideas').id)
    s().archiveDoneInLane(laneOf('b-atlas', 'cards', 'Done').id)
    expect(s().items.find((item) => item.id === id)?.archived ?? false).toBe(false)
    expect(s().items.find((item) => item.id === id)?.resolvedAt).toBeDefined()
  })
})

describe('v49 workspace migration', () => {
  function oldWorkspace() {
    const board = (id: string, band: Board['band']): Board => ({ id, name: id, band, description: '' })
    const boards = [board('b-team', 'team'), board('b-program', 'program'), board('b-portfolio', 'portfolio')]
    const flows: BoardFlow[] = [
      { id: 'f-team-cards', boardId: 'b-team', kind: 'cards', name: 'Cards', order: 0 },
      { id: 'f-team-init', boardId: 'b-team', kind: 'initiatives', name: 'Initiatives', order: 0 },
      { id: 'f-program-init', boardId: 'b-program', kind: 'initiatives', name: 'Initiatives', order: 0 },
      { id: 'f-port-cards', boardId: 'b-portfolio', kind: 'cards', name: 'Cards', order: 0 },
    ]
    const oldFlow = (flowId: string, boardId: string, backlogHasChild = false): Lane[] => {
      const rootId = `root-${flowId}`
      const backlogId = `backlog-${flowId}`
      const lanes: Lane[] = [
        { id: rootId, boardId, parentId: null, order: 0, name: '', orientation: 'columns', flowId },
        { id: backlogId, boardId, parentId: rootId, order: 0, name: 'Backlog', stage: 'backlog', flowId },
        { id: `ns-${flowId}`, boardId, parentId: rootId, order: 1, name: 'Not Started', stage: 'notStarted', flowId },
        { id: `ip-${flowId}`, boardId, parentId: rootId, order: 2, name: 'In Progress', stage: 'inProgress', flowId },
        { id: `done-${flowId}`, boardId, parentId: rootId, order: 3, name: 'Done', stage: 'done', flowId },
      ]
      if (backlogHasChild) {
        lanes.splice(2, 0, {
          id: `backlog-cell-${flowId}`,
          boardId,
          parentId: backlogId,
          order: 0,
          name: 'Raw idea',
          flowId,
        })
      }
      return lanes
    }
    const lanes: Lane[] = [
      ...oldFlow('f-team-cards', 'b-team', true),
      ...oldFlow('f-team-init', 'b-team'),
      ...oldFlow('f-program-init', 'b-program'),
      ...oldFlow('f-port-cards', 'b-portfolio'),
    ]
    const items: Item[] = [
      {
        id: 'card-backlog',
        title: 'Old backlog card',
        typeId: 't-story',
        createdAt: 1,
        log: [{ id: 'l-cb', at: 1, kind: 'created' }],
      },
      {
        id: 'init-backlog',
        title: 'Old backlog initiative',
        typeId: 't-initiative',
        createdAt: 1,
        assignees: ['u-1'],
        log: [{ id: 'l-ib', at: 1, kind: 'created' }],
      },
      {
        id: 'child-committed',
        title: 'Child in delivery',
        typeId: 't-story',
        createdAt: 1,
        log: [{ id: 'l-cc', at: 1, kind: 'created' }],
      },
      {
        id: 'card-not-started',
        title: 'Old not-started card',
        typeId: 't-story',
        createdAt: 1,
        log: [
          { id: 'l-ns', at: 1, kind: 'created' },
          { id: 'l-ns-move', at: 2, kind: 'moved', fromStage: 'notStarted', toStage: 'inProgress', note: 'Not Started → In Progress' },
        ],
      },
      {
        id: 'port-card',
        title: 'Portfolio backlog card',
        typeId: 't-story',
        createdAt: 1,
        log: [{ id: 'l-pc', at: 1, kind: 'created' }],
      },
    ]
    const placements: Placement[] = [
      { id: 'pl-cb', boardId: 'b-team', itemId: 'card-backlog', laneId: 'backlog-cell-f-team-cards', rank: 0 },
      { id: 'pl-ib', boardId: 'b-team', itemId: 'init-backlog', laneId: 'backlog-f-team-init', rank: 0 },
      { id: 'pl-cc', boardId: 'b-team', itemId: 'child-committed', laneId: 'ns-f-team-cards', rank: 0 },
      { id: 'pl-ns', boardId: 'b-team', itemId: 'card-not-started', laneId: 'ns-f-team-cards', rank: 1 },
      { id: 'pl-pc', boardId: 'b-portfolio', itemId: 'port-card', laneId: 'backlog-f-port-cards', rank: 0 },
    ]
    const templateLanes: TemplateLane[] = [
      { key: 'k0', flowKey: 't0', parentKey: null, order: 0, name: 'Backlog', stage: 'backlog' },
      { key: 'k1', flowKey: 't0', parentKey: 'k0', order: 0, name: 'Idea' },
      { key: 'k2', flowKey: 't0', parentKey: null, order: 1, name: 'Ready', stage: 'notStarted' },
      { key: 'k3', flowKey: 't0', parentKey: null, order: 2, name: 'Done', stage: 'done' },
    ]
    return {
      boards,
      flows,
      lanes,
      items,
      placements,
      edges: [{ id: 'e-1', kind: 'decomposition' as const, from: 'init-backlog', to: 'child-committed' }],
      links: [],
      issueTypes: [
        { id: 't-story', name: 'User Story', color: '#0ea5e9' },
        { id: 't-initiative', name: 'Initiative', color: '#6366f1' },
        { id: 't-none', name: 'None', color: '#64748b' },
      ],
      boardTemplates: [
        {
          id: 'custom-old-template',
          name: 'Old template',
          band: 'team' as const,
          flows: [{ key: 't0', kind: 'cards' as const, name: 'Cards', order: 0 }],
          lanes: templateLanes,
        },
      ],
      users: [{ id: 'u-1', name: 'Ada' }],
    }
  }

  it('creates discovery flows, moves Backlog work there, converts backlog initiatives and normalises templates', () => {
    const legacy = oldWorkspace() as unknown as Record<string, unknown>
    const migrated = migrateState(legacy) as unknown as {
      boards: Board[]
      flows: BoardFlow[]
      lanes: Lane[]
      items: Item[]
      placements: Placement[]
      edges: { id: string; from: string; to: string }[]
      boardTemplates: { id: string; flows: BoardFlow[]; lanes: TemplateLane[] }[]
    }
    const discovery = (boardId: string) => migrated.flows.find((flow) => flow.boardId === boardId && flow.kind === 'discovery')
    expect(discovery('b-team')).toBeDefined()
    expect(discovery('b-program')).toBeDefined()
    expect(discovery('b-portfolio')).toBeUndefined()

    for (const boardId of ['b-team', 'b-program']) {
      const flow = discovery(boardId)!
      expect(
        topLevelLanes(migrated.lanes, flow.id).map((lane) => [lane.name, lane.stage]),
      ).toEqual([
        ['Ideas', 'ideas'],
        ['Explore', 'explore'],
        ['Ready to commit', 'readyToCommit'],
      ])
    }

    for (const flow of migrated.flows.filter((entry) => entry.kind !== 'discovery')) {
      expect(topLevelLanes(migrated.lanes, flow.id).map((lane) => lane.stage)).toEqual([
        'committed',
        'inProgress',
        'done',
      ])
      expect(migrated.lanes.some((lane) => lane.flowId === flow.id && (lane.stage as Stage) === 'backlog')).toBe(false)
    }
    expect(migrated.lanes.some((lane) => lane.id === 'backlog-f-team-cards' || lane.id === 'backlog-cell-f-team-cards')).toBe(false)

    const teamIdeas = topLevelLanes(migrated.lanes, discovery('b-team')!.id).find((lane) => lane.stage === 'ideas')!
    const cardPlacement = migrated.placements.find((p) => p.itemId === 'card-backlog')!
    expect(cardPlacement.laneId).toBe(teamIdeas.id)
    expect(migrated.items.find((i) => i.id === 'card-backlog')?.typeId).toBe('t-story')
    const cardLog = migrated.items.find((i) => i.id === 'card-backlog')!.log!
    expect(cardLog.some((entry) => entry.note === 'Backlog → Discovery: Ideas' && entry.toStage === 'ideas')).toBe(true)

    const init = migrated.items.find((i) => i.id === 'init-backlog')!
    expect(init.typeId).toBe(NONE_TYPE_ID)
    expect(init.log?.some((entry) => entry.kind === 'edited' && entry.note?.includes('was Initiative'))).toBe(true)
    expect(migrated.placements.find((p) => p.itemId === 'init-backlog')?.laneId).toBe(teamIdeas.id)
    expect(migrated.edges.some((edge) => edge.from === 'init-backlog' && edge.to === 'child-committed')).toBe(true)

    const nsPlacement = migrated.placements.find((p) => p.itemId === 'card-not-started')!
    expect(nsPlacement.laneId).toBe('ns-f-team-cards')
    expect(effectiveStage(migrated.lanes, nsPlacement.laneId)).toBe('committed')
    const nsLog = migrated.items.find((i) => i.id === 'card-not-started')!.log!
    expect(nsLog.find((entry) => entry.kind === 'moved')).toMatchObject({ fromStage: 'committed', toStage: 'inProgress' })

    const portfolioCommitted = topLevelLanes(migrated.lanes, 'f-port-cards').find((lane) => lane.stage === 'committed')!
    expect(migrated.placements.find((p) => p.itemId === 'port-card')?.laneId).toBe(portfolioCommitted.id)

    const template = migrated.boardTemplates.find((entry) => entry.id === 'custom-old-template')!
    expect(template.flows.some((flow) => flow.kind === 'discovery')).toBe(false)
    expect(template.lanes.map((lane) => [lane.name, lane.stage])).toEqual([
      ['Ready', 'committed'],
      ['Done', 'done'],
      ['Committed', 'committed'],
      ['In Progress', 'inProgress'],
      ['Done', 'done'],
    ])

    const again = migrateState(structuredClone(migrated) as unknown as Record<string, unknown>) as unknown as typeof migrated
    expect(again.flows.map((flow) => flow.id)).toEqual(migrated.flows.map((flow) => flow.id))
    expect(again.lanes.map((lane) => lane.id)).toEqual(migrated.lanes.map((lane) => lane.id))
    expect(again.placements).toEqual(migrated.placements)
    expect(again.edges).toEqual(migrated.edges)
    expect(again.items.map((i) => [i.id, i.typeId])).toEqual(migrated.items.map((i) => [i.id, i.typeId]))
    expect(again.boardTemplates.find((entry) => entry.id === 'custom-old-template')?.lanes).toEqual(template.lanes)
  })
})
