import { describe, expect, it } from 'vitest'
import { buildProgramWorkMap, dependencyLinkCount, matchProgramWorkMap, programInitiativeNodeId, programTeamNodeId } from './programWorkMap'
import type { Board, Edge, IssueType, Item, ItemLink, Lane, Placement } from './types'

const boards: Board[] = [
  { id: 'b-delivery', name: 'Product Delivery', band: 'program', description: '' },
  { id: 'b-atlas', name: 'Team Atlas', band: 'team', description: '' },
  { id: 'b-nova', name: 'Team Nova', band: 'team', description: '' },
  { id: 'b-platform', name: 'Team Platform', band: 'team', description: '' },
]
const issueTypes: IssueType[] = [
  { id: 't-initiative', name: 'Initiative', color: '#64748b' },
  { id: 't-story', name: 'User Story', color: '#0ea5e9' },
  { id: 't-subtask', name: 'Sub-task', color: '#94a3b8' },
]
const lane = (id: string, boardId: string, stage: Lane['stage']): Lane => ({
  id,
  boardId,
  parentId: null,
  order: 0,
  name: id,
  flowId: `f-${boardId}`,
  stage,
})
const lanes: Lane[] = [
  lane('l-delivery', 'b-delivery', 'inProgress'),
  lane('l-atlas', 'b-atlas', 'inProgress'),
  lane('l-nova', 'b-nova', 'inProgress'),
  lane('l-platform', 'b-platform', 'committed'),
  lane('l-atlas-done', 'b-atlas', 'done'),
]
const item = (id: string, title: string, typeId: string, extra: Partial<Item> = {}): Item => ({
  id,
  title,
  typeId,
  createdAt: 1,
  ...extra,
})
const place = (itemId: string, boardId: string, laneId = `l-${boardId.slice(2)}`): Placement => ({
  id: `p-${itemId}`,
  boardId,
  itemId,
  laneId,
})
const edge = (from: string, to: string): Edge => ({ id: `e-${from}-${to}`, kind: 'decomposition', from, to })
const link = (from: string, to: string): ItemLink => ({ id: `l-${from}-${to}`, from, to })

describe('buildProgramWorkMap', () => {
  it('connects teams to program-owned initiatives through descendant work, never linked-board initiatives or people', () => {
    const checkout = item('init-checkout', 'Checkout & billing', 't-initiative')
    const data = item('init-data', 'Data platform', 't-initiative')
    const billing = item('init-billing', 'Billing migration', 't-initiative')
    const billingCard = item('card-billing', 'Invoice numbering', 't-story', { assignees: ['u-maya'] })
    const identity = item('init-identity', 'Identity platform', 't-initiative')
    const identityCard = item('card-identity', 'SSO contract', 't-story')
    const unrelated = item('init-other', 'Nova own initiative', 't-initiative')
    const items = [checkout, data, billing, billingCard, identity, identityCard, unrelated]
    const edges = [
      edge('init-checkout', 'init-billing'),
      edge('init-billing', 'card-billing'),
      edge('init-data', 'init-identity'),
      edge('init-identity', 'card-identity'),
      // Not under a program initiative: never contributes to the map.
      edge('init-other', 'card-identity'),
    ]
    const placements = [
      place('init-checkout', 'b-delivery', 'l-delivery'),
      place('init-data', 'b-delivery', 'l-delivery'),
      place('init-billing', 'b-atlas', 'l-atlas'),
      place('card-billing', 'b-atlas', 'l-atlas'),
      place('init-identity', 'b-nova', 'l-nova'),
      place('card-identity', 'b-nova', 'l-nova'),
      place('init-other', 'b-nova', 'l-nova'),
    ]
    const map = buildProgramWorkMap({
      boardId: 'b-delivery',
      boards,
      items,
      edges,
      placements,
      lanes,
      issueTypes,
    })
    expect(map.initiatives.map((initiative) => initiative.itemId)).toEqual(['init-checkout', 'init-data'])
    expect(map.teams.map((team) => team.name)).toEqual(['Team Atlas', 'Team Nova'])
    expect(map.initiatives[0].teamNodeIds).toEqual([programTeamNodeId('b-atlas')])
    expect(map.initiatives[1].teamNodeIds).toEqual([programTeamNodeId('b-nova')])
    expect(map.teams[0]).toMatchObject({
      id: 'team:b-atlas',
      name: 'Team Atlas',
      initiativeNodeIds: [programInitiativeNodeId('init-checkout')],
    })
    expect(map.edges).toEqual([
      {
        id: `contribution:team:b-atlas->work:init-checkout`,
        kind: 'contribution',
        from: 'team:b-atlas',
        to: 'work:init-checkout',
        initiativeNodeId: 'work:init-checkout',
        itemIds: ['init-billing', 'card-billing'],
      },
      {
        id: `contribution:team:b-nova->work:init-data`,
        kind: 'contribution',
        from: 'team:b-nova',
        to: 'work:init-data',
        initiativeNodeId: 'work:init-data',
        itemIds: ['init-identity', 'card-identity'],
      },
    ])
    // No people names or person edges exist on a Program map.
    expect(JSON.stringify(map)).not.toContain('u-maya')
    expect(JSON.stringify(map)).not.toContain('init-other')
  })

  it('follows cross-team dependency chains, including unassigned target work, at team level', () => {
    const initiative = item('init-checkout', 'Checkout & billing', 't-initiative')
    const atlasWork = item('init-billing', 'Billing migration', 't-initiative')
    const atlasCard = item('card-billing', 'Invoice numbering', 't-story')
    const novaWork = item('card-nova', 'Identity contract', 't-story')
    const platformWork = item('card-platform', 'Endpoint', 't-story')
    const items = [initiative, atlasWork, atlasCard, novaWork, platformWork]
    const edges = [
      edge('init-checkout', 'init-billing'),
      edge('init-billing', 'card-billing'),
    ]
    const placements = [
      place('init-checkout', 'b-delivery', 'l-delivery'),
      place('init-billing', 'b-atlas', 'l-atlas'),
      place('card-billing', 'b-atlas', 'l-atlas'),
      place('card-nova', 'b-nova', 'l-nova'),
      place('card-platform', 'b-platform', 'l-platform'),
    ]
    const links = [
      link('card-nova', 'card-billing', ),
      link('card-platform', 'card-nova'),
      // Same-board dependency is not a cross-team edge.
      link('init-billing', 'card-billing'),
    ]
    const map = buildProgramWorkMap({
      boardId: 'b-delivery',
      boards,
      items,
      edges,
      links,
      placements,
      lanes,
      issueTypes,
    })
    expect(map.teams.map((team) => team.name)).toEqual(['Team Atlas', 'Team Nova', 'Team Platform'])
    expect(map.edges.filter((entry) => entry.kind === 'dependency')).toEqual([
      {
        id: 'dependency:team:b-atlas->team:b-nova:init-checkout',
        kind: 'dependency',
        from: 'team:b-atlas',
        to: 'team:b-nova',
        initiativeNodeId: 'work:init-checkout',
        itemIds: ['card-billing'],
        blockerItemIds: ['card-nova'],
        dependencyPairs: [{ sourceItemId: 'card-billing', blockerItemId: 'card-nova' }],
      },
      {
        id: 'dependency:team:b-nova->team:b-platform:init-checkout',
        kind: 'dependency',
        from: 'team:b-nova',
        to: 'team:b-platform',
        initiativeNodeId: 'work:init-checkout',
        itemIds: ['card-nova'],
        blockerItemIds: ['card-platform'],
        dependencyPairs: [{ sourceItemId: 'card-nova', blockerItemId: 'card-platform' }],
      },
    ])
  })

  it('ignores archived boards and work, and empty program boards are honest', () => {
    const initiative = item('init-checkout', 'Checkout', 't-initiative')
    const archivedBoard: Board = { id: 'b-archived', name: 'Old Team', band: 'team', description: '', archived: true }
    const archivedWork = item('card-old', 'Old work', 't-story')
    const liveWork = item('card-live', 'Live work', 't-story')
    const map = buildProgramWorkMap({
      boardId: 'b-delivery',
      boards: [...boards, archivedBoard],
      items: [initiative, archivedWork, liveWork],
      edges: [edge('init-checkout', 'card-old'), edge('init-checkout', 'card-live')],
      placements: [
        place('init-checkout', 'b-delivery', 'l-delivery'),
        place('card-old', 'b-archived', 'l-atlas'),
        place('card-live', 'b-atlas', 'l-atlas'),
      ],
      lanes: [...lanes, lane('l-archived', 'b-archived', 'inProgress')],
      issueTypes,
    })
    expect(map.teams.map((team) => team.name)).toEqual(['Team Atlas'])
    expect(map.edges[0].itemIds).toEqual(['card-live'])
    expect(
      buildProgramWorkMap({
        boardId: 'b-delivery',
        boards,
        items: [item('init-other', 'Other', 't-initiative')],
        edges: [],
        placements: [place('init-other', 'b-atlas', 'l-atlas')],
        lanes,
        issueTypes,
      }),
    ).toEqual({ boardId: 'b-delivery', initiatives: [], teams: [], edges: [] })
  })
})

  it('keeps dependency edges scoped to live delivery team work and allows an initiative-to-team edge', () => {
    const initiative = item('init-checkout', 'Checkout & billing', 't-initiative')
    const atlasBlocker = item('card-atlas', 'Atlas blocker', 't-story')
    const programBlocker = item('card-program', 'Program-owned work', 't-story')
    const discoveryBlocker = item('option-discovery', 'Discovery option', 't-story')
    const archivedBlocker = item('card-archived', 'Archived blocker', 't-story', { archived: true })
    const doneBlocker = item('card-done', 'Done blocker', 't-story')
    const map = buildProgramWorkMap({
      boardId: 'b-delivery',
      boards,
      items: [initiative, atlasBlocker, programBlocker, discoveryBlocker, archivedBlocker, doneBlocker],
      edges: [],
      links: [
        link('card-atlas', 'init-checkout'),
        link('card-program', 'init-checkout'),
        link('option-discovery', 'init-checkout'),
        link('card-archived', 'init-checkout'),
        link('card-done', 'init-checkout'),
      ],
      placements: [
        place('init-checkout', 'b-delivery', 'l-delivery'),
        place('card-atlas', 'b-atlas', 'l-atlas'),
        place('card-program', 'b-delivery', 'l-delivery'),
        place('option-discovery', 'b-atlas', 'l-ideas'),
        place('card-archived', 'b-atlas', 'l-atlas'),
        place('card-done', 'b-atlas', 'l-atlas-done'),
      ],
      lanes: [...lanes, { ...lane('l-ideas', 'b-atlas', 'ideas'), flowId: 'f-discovery' }],
      issueTypes,
    })
    expect(map.teams.map((team) => team.id)).toEqual([programTeamNodeId('b-atlas')])
    expect(map.edges).toEqual([
      {
        id: 'dependency:work:init-checkout->team:b-atlas:init-checkout',
        kind: 'dependency',
        from: programInitiativeNodeId('init-checkout'),
        to: programTeamNodeId('b-atlas'),
        initiativeNodeId: programInitiativeNodeId('init-checkout'),
        itemIds: ['init-checkout'],
        blockerItemIds: ['card-atlas'],
        dependencyPairs: [{ sourceItemId: 'init-checkout', blockerItemId: 'card-atlas' }],
      },
    ])
  })

describe('dependencyLinkCount', () => {
  it('counts distinct item dependency links across nested program initiatives', () => {
    const parent = item('init-parent', 'Parent programme', 't-initiative')
    const child = item('init-child', 'Child programme', 't-initiative')
    const atlasWait = item('card-atlas-wait', 'Atlas waits on Nova', 't-story')
    const novaWait = item('card-nova-wait', 'Nova waits on Atlas', 't-story')
    const novaOne = item('card-nova-one', 'Nova blocker one', 't-story')
    const novaTwo = item('card-nova-two', 'Nova blocker two', 't-story')
    const map = buildProgramWorkMap({
      boardId: 'b-delivery',
      boards,
      items: [parent, child, atlasWait, novaWait, novaOne, novaTwo],
      edges: [
        edge('init-parent', 'init-child'),
        edge('init-child', 'card-atlas-wait'),
        edge('init-child', 'card-nova-wait'),
        edge('init-child', 'card-nova-one'),
        edge('init-child', 'card-nova-two'),
      ],
      links: [
        link('card-nova-one', 'card-atlas-wait'),
        link('card-nova-two', 'card-atlas-wait'),
        link('card-atlas-wait', 'card-nova-wait'),
      ],
      placements: [
        place('init-parent', 'b-delivery', 'l-delivery'),
        place('init-child', 'b-delivery', 'l-delivery'),
        place('card-atlas-wait', 'b-atlas', 'l-atlas'),
        place('card-nova-wait', 'b-nova', 'l-nova'),
        place('card-nova-one', 'b-nova', 'l-nova'),
        place('card-nova-two', 'b-nova', 'l-nova'),
      ],
      lanes,
      issueTypes,
    })
    const dependencies = map.edges.filter((entry) => entry.kind === 'dependency')
    // Both nested program initiatives copy each direction's edge, but only three links exist.
    expect(dependencies).toHaveLength(4)
    expect(dependencyLinkCount(dependencies)).toBe(3)
    const atlasDependsOnNova = dependencies.filter(
      (entry) => entry.from === programTeamNodeId('b-atlas') && entry.to === programTeamNodeId('b-nova'),
    )
    const novaDependsOnAtlas = dependencies.filter(
      (entry) => entry.from === programTeamNodeId('b-nova') && entry.to === programTeamNodeId('b-atlas'),
    )
    expect(dependencyLinkCount(atlasDependsOnNova)).toBe(2)
    expect(dependencyLinkCount(novaDependsOnAtlas)).toBe(1)
  })
})

describe('matchProgramWorkMap', () => {
  it('matches team and initiative names and lights their connected nodes', () => {
    const initiative = item('init-checkout', 'Checkout & billing', 't-initiative')
    const work = item('card-work', 'Invoice numbering', 't-story')
    const map = buildProgramWorkMap({
      boardId: 'b-delivery',
      boards,
      items: [initiative, work],
      edges: [edge('init-checkout', 'card-work')],
      placements: [place('init-checkout', 'b-delivery'), place('card-work', 'b-atlas')],
      lanes,
      issueTypes,
    })
    const byTeam = matchProgramWorkMap(map, 'Atlas')!
    expect([...byTeam.teamNodeIds]).toEqual(['team:b-atlas'])
    expect([...byTeam.initiativeNodeIds]).toEqual(['work:init-checkout'])
    const byInitiative = matchProgramWorkMap(map, 'checkout')!
    expect([...byInitiative.initiativeNodeIds]).toEqual(['work:init-checkout'])
    expect([...byInitiative.teamNodeIds]).toEqual(['team:b-atlas'])
    expect(matchProgramWorkMap(map, '   ')).toBeNull()
  })
})
