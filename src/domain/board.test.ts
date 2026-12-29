import { describe, expect, it } from 'vitest'
import {
  activeBoards,
  boardsByBand,
  canAddInitiative,
  canDesignBoard,
  canRetype,
  canServeObjective,
  canSetParent,
  parentRefusal,
  duplicateBoard,
  canLinkWorkflow,
  linkableWorkflows,
  isPortfolio,
  portfolioBoardFor,
  lanesFromTemplate,
  objectiveInitiatives,
  portfolioInitiatives,
  templateFromBoard,
  boardInitiatives,
  initiativeCellOf,
  initiativeRanks,
} from './board'
import { buildBoardModel } from './boardModel'
import {
  canRemoveTemplateFlow,
  templateAddFlow,
  templateAddLane,
  templateChildren,
  templateDuplicateLane,
  templateInsertLaneAfter,
  templateLaneIsRow,
  templateLaneIsSection,
  templateMoveFlow,
  templateMoveLane,
  templateRemoveFlow,
  templateRemoveLane,
  templateRenameFlow,
  templateRenameLane,
  effectiveTemplateLaneKind,
  templateSetLaneKind,
  templateSetLanePolicy,
  templateSetLaneWip,
  templateSetOrientation,
  templateSplitLane,
  withInitiatives,
} from './template'
import { rollupOf } from './derive'
import { childrenOf, placementsInOrder, rootLane, topLevelLanes } from './lanes'
import { BUILT_IN_TEMPLATES } from './demo'
import { createFixture } from './fixture'
import type { BoardFlow, BoardTemplate, Lane, TemplateLane } from './types'

const names = (groups: ReturnType<typeof boardsByBand>) => groups.flatMap((g) => g.boards.map((b) => b.name))
/** The fixture's flow id for one of a board's trees. */
const flow = (flows: BoardFlow[], boardId: string, kind: 'cards' | 'initiatives' = 'cards'): string =>
  flows.find((f) => f.boardId === boardId && f.kind === kind)!.id

describe('board workspace — grouping, ordering and the name filter', () => {
  const s = createFixture()

  it('groups by board type top-down, then by name', () => {
    const groups = boardsByBand(s.boards)
    expect(groups.map((g) => g.band)).toEqual(['portfolio', 'program', 'team'])
    expect(groups.map((g) => g.boards.map((b) => b.name))).toEqual([
      ['Company Strategy'],
      ['Digital line of business', 'Growth value stream', 'Product Delivery'],
      ['Team Atlas', 'Team Nova'],
    ])
  })

  it('lists every board exactly once — the aggregation graph is a DAG, not a tree', () => {
    // Team Atlas is linked by two programs, so a nested rendering would have to
    // duplicate it or pick one parent.
    const ids = boardsByBand(s.boards).flatMap((g) => g.boards.map((b) => b.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBe(s.boards.length)
  })

  it('filters by name, ignoring case and surrounding space', () => {
    expect(names(boardsByBand(s.boards, 'company'))).toEqual(['Company Strategy'])
    expect(names(boardsByBand(s.boards, '  COMPANY '))).toEqual(['Company Strategy'])
    expect(boardsByBand(s.boards, 'zzz')).toEqual([])
  })

  it('finds a board by the words that describe it, as well as its name', () => {
    expect(names(boardsByBand(s.boards, 'delivery bridge'))).toEqual(['Product Delivery'])
    expect(names(boardsByBand(s.boards, 'lanes, limits'))).toEqual(['Team Nova'])
  })

  it('hides archived boards', () => {
    const archived = s.boards.map((b) => (b.id === 'b-atlas' ? { ...b, archived: true } : b))
    expect(names(boardsByBand(archived))).not.toContain('Team Atlas')
    expect(names(boardsByBand(archived))).toContain('Team Nova')
  })

  it('activeBoards is the pool every board-choosing surface filters through', () => {
    const archived = s.boards.map((b) => (b.id === 'b-atlas' ? { ...b, archived: true } : b))
    expect(activeBoards(archived).map((b) => b.id)).not.toContain('b-atlas')
    expect(activeBoards(archived)).toHaveLength(s.boards.length - 1)
  })

  it('includeArchived brings retired boards back into the list', () => {
    const archived = s.boards.map((b) => (b.id === 'b-atlas' ? { ...b, archived: true } : b))
    const withArchived = names(boardsByBand(archived, '', true))
    expect(withArchived).toContain('Team Atlas')
    expect(withArchived).toHaveLength(s.boards.length)
  })

  it('offers every team workflow and only a coordination board’s initiatives flow', () => {
    // Product Delivery already links Atlas's and Nova's initiatives flows.
    const candidates = linkableWorkflows(s.boards, s.flows, 'b-delivery')
    const keys = candidates.map(({ board, flow }) => `${board.id}:${flow.id}`)
    expect(keys).not.toContain('b-atlas:flow-b-atlas-initiatives')
    expect(keys).toEqual(
      expect.arrayContaining([
        'b-atlas:flow-b-atlas-cards',
        'b-atlas:flow-b-atlas-support',
        'b-nova:flow-b-nova-cards',
        'b-portfolio:flow-b-portfolio-initiatives',
      ]),
    )
    expect(keys).not.toContain('b-portfolio:flow-b-portfolio-cards')
    // Itself and a portfolio (which offers no workflows) are refused.
    expect(keys.some((key) => key.startsWith('b-strategy:') || key.startsWith('b-delivery:'))).toBe(false)
    expect(canLinkWorkflow(s.boards, s.flows, 'b-delivery', 'b-atlas', 'flow-b-atlas-support')).toBe(true)
    expect(canLinkWorkflow(s.boards, s.flows, 'b-delivery', 'b-atlas', 'flow-b-atlas-initiatives')).toBe(false)
    // A portfolio links no workflows; it reads only the initiatives mapped to its objectives.
    expect(linkableWorkflows(s.boards, s.flows, 'b-strategy')).toEqual([])
    expect(canLinkWorkflow(s.boards, s.flows, 'b-strategy', 'b-atlas', 'flow-b-atlas-initiatives')).toBe(false)
  })
})

describe('what a portfolio board reads', () => {
  const s = createFixture()
  const graph = { items: s.items, edges: s.edges, links: s.links, placements: s.placements, lanes: s.lanes }

  it('offers the current portfolio, or the first active portfolio from another board', () => {
    expect(portfolioBoardFor(s.boards, 'b-strategy')?.id).toBe('b-strategy')
    expect(portfolioBoardFor(s.boards, 'b-atlas')?.id).toBe('b-strategy')
    const retired = s.boards.map((b) => (b.id === 'b-strategy' ? { ...b, archived: true } : b))
    expect(portfolioBoardFor(retired, 'b-atlas')?.id).toBe('b-strategy')
    const second = [...s.boards, { ...s.boards.find((b) => b.id === 'b-strategy')!, id: 'b-strategy-2', name: 'Second strategy' }]
    expect(portfolioBoardFor(second, 'b-atlas')?.id).toBe('b-strategy')
    expect(portfolioBoardFor(second, 'b-strategy-2')?.id).toBe('b-strategy-2')
    const none = s.boards.map((b) => (b.id === 'b-strategy' ? { ...b, band: 'team' as const } : b))
    expect(portfolioBoardFor(none, 'b-atlas')).toBeUndefined()
  })

  it('holds no initiatives of its own, and reads only the outcomes mapped to its objectives', () => {
    // A portfolio is a lens: nothing is placed in its own initiatives flow.
    expect(boardInitiatives(graph, 'b-strategy', s.issueTypes)).toEqual([])
    const read = portfolioInitiatives(graph, s.issueTypes).map((item) => item.id)
    // Mapped to an objective, living on a programme board.
    expect(read).toContain('init-activation')
    expect(read).toContain('init-efficiency')
    // Unmapped roots are not read through any board: the portfolio is its objective attributions.
    expect(read).not.toContain('init-explore')
    expect(read).not.toContain('init-trust')
    // A nested team initiative is part of an outcome, not read as one of the portfolio's own.
    expect(read).not.toContain('init-signup')
  })
})

describe('what a board is a person’s to shape', () => {
  const s = createFixture()
  const board = (id: string) => s.boards.find((b) => b.id === id)

  it('a team and a programme are designed; a portfolio is not', () => {
    expect(canDesignBoard(board('b-atlas'))).toBe(true)
    expect(canDesignBoard(board('b-lob'))).toBe(true)
    expect(canDesignBoard(board('b-strategy'))).toBe(false)
  })

  it('a team and a programme make initiatives; a portfolio connects the ones that exist', () => {
    expect(canAddInitiative(board('b-atlas'))).toBe(true)
    expect(canAddInitiative(board('b-lob'))).toBe(true)
    expect(canAddInitiative(board('b-strategy'))).toBe(false)
  })

  it('a board that is not there reads as no portfolio, which is how the surfaces default', () => {
    expect(canDesignBoard(undefined)).toBe(true)
    expect(canAddInitiative(undefined)).toBe(true)
    expect(isPortfolio(undefined)).toBe(false)
  })
})

describe('which initiatives can serve an objective', () => {
  const s = createFixture()
  const graph = { items: s.items, edges: s.edges, links: s.links, placements: s.placements, lanes: s.lanes }
  const item = (id: string) => s.items.find((i) => i.id === id)

  it('a root outcome can, wherever its board sits; a nested initiative and a card cannot', () => {
    expect(canServeObjective(item('init-activation'), graph, s.issueTypes)).toBe(true)
    expect(canServeObjective(item('init-growth'), graph, s.issueTypes)).toBe(false)
    expect(canServeObjective(item('st-signup-form'), graph, s.issueTypes)).toBe(false)
    expect(canServeObjective(undefined, graph, s.issueTypes)).toBe(false)
  })

  it('offers the roots as candidates, and never an archived outcome', () => {
    const roots = objectiveInitiatives(graph, s.issueTypes).map((i) => i.id)
    expect(roots).toContain('init-activation')
    expect(roots).not.toContain('init-growth')
    expect(roots).not.toContain('st-signup-form')
    const archived = { ...item('init-activation')!, archived: true }
    expect(canServeObjective(archived, graph, s.issueTypes)).toBe(false)
  })
})

describe('board templates — a design, not its work', () => {
  const s = createFixture()
  const atlas = () => s.boards.find((b) => b.id === 'b-atlas')!

  it('every built-in template has exactly three delivery columns, one per stage', () => {
    // A board's root is exactly the three typed delivery columns. Discovery is board
    // infrastructure, never part of a template's design.
    for (const t of s.boardTemplates) {
      const top = templateChildren(t, null)
      expect(top.map((l) => l.stage)).toEqual(['committed', 'inProgress', 'done'])
      expect(t.flows.some((flow) => flow.kind === 'discovery')).toBe(false)
    }
  })

  it('the seeded Scrum template keeps its four columns and their cells', () => {
    const scrum = s.boardTemplates.find((t) => t.name === 'Scrum')!
    const scrumCards = scrum.flows.find((flow) => flow.kind === 'cards')!
    const top = templateChildren(scrum, null, scrumCards.key)
    expect(top.map((l) => l.name)).toEqual(['Ready to Start', 'In Progress', 'Done'])
    const kids = (key: string) => templateChildren(scrum, key).map((l) => l.name)
    expect(kids('k1')).toEqual(['Backlog Refinement', 'Current Sprint'])
    expect(kids('k4')).toEqual(['Working on', 'Ready for Review', 'Review'])
    // The reference board's two green columns are one Done column with two cells.
    expect(kids('k8')).toEqual(['Ready for Delivery', 'Done'])
    // It is a usable design: instantiating it yields those columns and nothing else.
    let n = 0
    const { flows, lanes } = lanesFromTemplate(scrum, 'b', () => `id${++n}`)
    // A team template carries the initiatives flow first, then its cards flow.
    expect(flows.map((f) => f.kind)).toEqual(['initiatives', 'cards'])
    const cards = flows.find((f) => f.kind === 'cards')!
    const root = rootLane(lanes, cards.id)!
    expect(lanes.filter((l) => l.parentId === root.id)).toHaveLength(3)
    expect(lanes.filter((l) => l.stage === 'done' && l.flowId === cards.id)).toHaveLength(1)
    const initiatives = flows.find((f) => f.kind === 'initiatives')!
    expect(topLevelLanes(lanes, initiatives.id).map((l) => l.name)).toEqual([
      'Committed',
      'In Progress',
      'Done',
    ])
  })

  it('ships the Upstream Kanban template as one flow, with the picture’s cells in order', () => {
    const t = s.boardTemplates.find((template) => template.name === 'Upstream Kanban')!
    expect(t.flows.filter((flow) => flow.kind === 'cards').map((flow) => flow.name)).toEqual(['End to end'])

    const cells = (key: string | null) => templateChildren(t, key, 'f0').map((lane) => lane.name)
    // The old Backlog root left delivery with the discovery flow; the remaining three roots stay.
    expect(cells(null)).toEqual(['Ready', 'In Progress', 'Done'])
    expect(cells('c6')).toEqual(['Ready to Pull', 'Next'])
    expect(cells('c9')).toEqual(['Being Pulled', 'Analysis', 'Development', 'Test', 'UAT'])
    expect(cells('c16')).toEqual(['Pulled', 'Ready to Deploy'])

    // A usable design: one cards flow, three delivery roots, every lane inside that flow.
    let n = 0
    const { flows, lanes } = lanesFromTemplate(t, 'b', () => `id${++n}`)
    expect(flows.filter((flow) => flow.kind === 'cards').map((flow) => flow.name)).toEqual(['End to end'])
    for (const flow of flows) {
      const root = lanes.find((lane) => lane.parentId === null && lane.flowId === flow.id)!
      const columns = lanes.filter((lane) => lane.parentId === root.id)
      expect(columns.map((lane) => lane.stage)).toEqual(['committed', 'inProgress', 'done'])
    }
    expect(flows.find((flow) => flow.kind === 'initiatives')).toBeTruthy()
  })

  it('ships a collection of common designs, each with the three delivery columns', () => {
    const names = BUILT_IN_TEMPLATES.map((template) => template.name)
    for (const name of [
      'Basic Kanban',
      'Personal Kanban',
      'Scrumban',
      'Shape Up',
      'Incident Response',
      'Design Sprint',
      'Feature Flow',
      'Scrum',
      'Upstream Kanban',
      'Marketing',
      'Sales Pipeline',
      'Hiring',
      'Onboarding',
    ]) {
      expect(names, name).toContain(name)
    }

    for (const template of BUILT_IN_TEMPLATES) {
      // Keys are what a template is edited and instantiated by, so two lanes cannot share one.
      expect(new Set(template.lanes.map((lane) => lane.key)).size, template.name).toBe(template.lanes.length)
      for (const flow of template.flows) {
        const roots = templateChildren(template, null, flow.key)
        expect(roots.map((lane) => lane.stage), `${template.name}/${flow.name}`).toEqual([
          'committed',
          'inProgress',
          'done',
        ])
      }
    }

    // Every one of them is a usable design: it instantiates into the flows and columns it names.
    let n = 0
    for (const template of BUILT_IN_TEMPLATES) {
      const { flows, lanes } = lanesFromTemplate(template, `b-${template.id}`, () => `id${++n}`)
      expect(flows.map((flow) => flow.name), template.name).toEqual(template.flows.map((flow) => flow.name))
      for (const flow of flows) {
        const root = lanes.find((lane) => lane.parentId === null && lane.flowId === flow.id)!
        expect(lanes.filter((lane) => lane.parentId === root.id).map((lane) => lane.stage), template.name).toEqual([
          'committed',
          'inProgress',
          'done',
        ])
      }
    }
  })

  it('ships non-software starter designs for marketing, sales, hiring and onboarding', () => {
    const byName = (name: string) => s.boardTemplates.find((template) => template.name === name)!
    const cardsFlow = (template: BoardTemplate, name: string) =>
      template.flows.find((flow) => flow.kind === 'cards' && flow.name === name)!
    const roots = (template: BoardTemplate, flowName: string) =>
      templateChildren(template, null, cardsFlow(template, flowName).key)
    const kids = (template: BoardTemplate, flowName: string, parentName: string) => {
      const flow = cardsFlow(template, flowName)
      const parent = template.lanes.find((lane) => lane.flowKey === flow.key && lane.name === parentName)!
      return templateChildren(template, parent.key, flow.key).map((lane) => lane.name)
    }

    const marketing = byName('Marketing')
    expect(roots(marketing, 'Campaigns').map((lane) => lane.name)).toEqual([
      'Planned',
      'In Progress',
      'Published',
    ])
    expect(kids(marketing, 'Campaigns', 'Planned')).toEqual(['Briefed', 'Scheduled'])
    expect(kids(marketing, 'Campaigns', 'In Progress')).toEqual(['Creating', 'Review'])
    expect(kids(marketing, 'Campaigns', 'Published')).toEqual(['Live', 'Measured'])

    const sales = byName('Sales Pipeline')
    expect(roots(sales, 'Pipeline').map((lane) => lane.name)).toEqual([
      'Qualified',
      'Active',
      'Closed',
    ])
    expect(kids(sales, 'Pipeline', 'Qualified')).toEqual(['To contact', 'Discovery booked'])
    expect(kids(sales, 'Pipeline', 'Active')).toEqual(['Discovery', 'Proposal', 'Negotiation'])
    expect(kids(sales, 'Pipeline', 'Closed')).toEqual(['Won', 'Lost'])

    const hiring = byName('Hiring')
    expect(roots(hiring, 'Hiring').map((lane) => lane.name)).toEqual([
      'Applied',
      'Interviewing',
      'Decided',
    ])
    expect(kids(hiring, 'Hiring', 'Applied')).toEqual(['New', 'Shortlisted'])
    expect(kids(hiring, 'Hiring', 'Interviewing')).toEqual(['Screen', 'Interview', 'Offer'])
    expect(kids(hiring, 'Hiring', 'Decided')).toEqual(['Offer accepted', 'Not moving forward'])

    const onboarding = byName('Onboarding')
    expect(roots(onboarding, 'Onboarding').map((lane) => lane.name)).toEqual([
      'Ready',
      'Onboarding',
      'Settled',
    ])
    expect(kids(onboarding, 'Onboarding', 'Ready')).toEqual(['Paperwork', 'Setup'])
    expect(kids(onboarding, 'Onboarding', 'Onboarding')).toEqual(['First week', 'First 30 days'])
    expect(kids(onboarding, 'Onboarding', 'Settled')).toEqual(['30-day review', '90-day review'])

    for (const [template, flowName] of [
      [marketing, 'Campaigns'],
      [sales, 'Pipeline'],
      [hiring, 'Hiring'],
      [onboarding, 'Onboarding'],
    ] as const) {
      expect(roots(template, flowName).map((lane) => lane.stage)).toEqual([
        'committed',
        'inProgress',
        'done',
      ])
      expect(template.defaultCardTypeId).toBe('t-task')
    }
  })

  it('captures the lane tree below the root, keyed rather than ided', () => {
    const t = templateFromBoard('t1', 'Team flow', atlas(), s.lanes, s.flows)
    // Team Atlas carries two cards flows; this reads the first one's tree.
    const first = t.flows.find((flow) => flow.kind === 'cards')!.key
    const lanes = t.lanes.filter((l) => l.flowKey === first)
    expect(t.band).toBe('team')
    expect(lanes.map((l) => l.name)).toEqual(['Committed', 'In Progress', 'Dev', 'Test', 'Done'])
    // No real lane ids — they are minted per instantiation.
    expect(lanes.every((l) => Boolean(l.key) && !('id' in l))).toBe(true)
    // The root is structural: top-level columns point at it, nothing points at the root's id.
    expect(lanes.filter((l) => l.parentKey === null).map((l) => l.name)).toEqual([
      'Committed',
      'In Progress',
      'Done',
    ])
    const ip = lanes.find((l) => l.name === 'In Progress')!
    expect(lanes.filter((l) => l.parentKey === ip.key).map((l) => l.name)).toEqual(['Dev', 'Test'])
    // Stages and WIP limits ride along.
    expect(lanes.find((l) => l.name === 'Done')?.stage).toBe('done')
    expect(lanes.find((l) => l.name === 'Committed')?.wipLimit).toBe(1)
  })

  it('carries no work and no org-specific wiring', () => {
    const t = templateFromBoard('t1', 'Team flow', atlas(), s.lanes, s.flows)
    expect(JSON.stringify(t)).not.toMatch(/linkedWorkflows|itemId|placement/)
    expect(t).not.toHaveProperty('items')
    expect(t).not.toHaveProperty('linkedWorkflows')
  })

  it('instantiates with fresh, unique ids and the structure intact', () => {
    const t = templateFromBoard('t1', 'Team flow', atlas(), s.lanes, s.flows)
    const before = JSON.stringify(t)

    let n = 0
    const { flows, lanes } = lanesFromTemplate(t, 'new-board', () => `id-${++n}`)
    expect(new Set(lanes.map((l) => l.id)).size).toBe(lanes.length)
    expect(lanes.every((l) => l.boardId === 'new-board')).toBe(true)
    expect(flows.every((f) => f.boardId === 'new-board')).toBe(true)
    expect(flows.map((f) => f.kind)).toEqual(['initiatives', 'cards', 'cards'])
    const firstCards = flows.find((flow) => flow.kind === 'cards')!
    const root = rootLane(lanes, firstCards.id)!
    expect(lanes.filter((l) => l.parentId !== null).map((l) => l.name)).toEqual(t.lanes.map((l) => l.name))
    expect(lanes.filter((l) => l.parentId !== null).map((l) => l.stage)).toEqual(t.lanes.map((l) => l.stage))
    expect(lanes.filter((l) => l.parentId !== null).map((l) => l.wipLimit)).toEqual(t.lanes.map((l) => l.wipLimit))
    // The root parents the top-level columns; Dev/Test keep In Progress as their parent.
    expect(lanes.filter((l) => l.parentId === root.id).map((l) => l.name)).toEqual([
      'Committed',
      'In Progress',
      'Done',
    ])
    const ip = lanes.find((l) => l.name === 'In Progress' && l.flowId === firstCards.id)!
    expect(lanes.filter((l) => l.parentId === ip.id).map((l) => l.name)).toEqual(['Dev', 'Test'])
    // The template is untouched, so it can be used again.
    expect(JSON.stringify(t)).toBe(before)
  })
})

describe('a template is the design of the boards it makes', () => {
  const s = createFixture()

  it('captures every flow a board reads — its cards flows and its initiatives', () => {
    const atlas = s.boards.find((b) => b.id === 'b-atlas')!
    const flowsWithMark = s.flows.map((f) => (f.id === flow(s.flows, 'b-atlas') ? { ...f, color: '#f43f5e', icon: 'rocket' } : f))
    const escalations: BoardFlow = { id: 'f-escalations', boardId: 'b-atlas', kind: 'cards', name: 'Escalations', order: 2 }
    const lanes = [
      ...s.lanes,
      { id: 'l-escalations', boardId: 'b-atlas', parentId: null, order: 0, name: '', flowId: 'f-escalations', orientation: 'columns' as const },
      { id: 'l-escalations-backlog', boardId: 'b-atlas', parentId: 'l-escalations', order: 0, name: 'Backlog', flowId: 'f-escalations', stage: 'backlog' as const },
    ]
    const template = templateFromBoard('t-two', 'Two flows', atlas, lanes, [...flowsWithMark, escalations])

    // A team's design is what it draws (its cards flows) plus the shape the organisation reads
    // through it (its initiatives flow) — both are part of the board being templateUrl'd.
    expect(template.flows.map((f) => f.name)).toEqual(['Initiatives', 'Cards', 'Support', 'Escalations'])
    expect(template.flows.find((f) => f.name === 'Cards')).toMatchObject({ color: '#f43f5e', icon: 'rocket' })
    expect(template.flows.map((f) => f.kind)).toEqual(['initiatives', 'cards', 'cards', 'cards'])
    expect(template.lanes.every((l) => template.flows.some((f) => f.key === l.flowKey))).toBe(true)
    // The third cards flow's own tree, with its own top level.
    const third = template.flows[3].key
    expect(template.lanes.filter((l) => l.flowKey === third).map((l) => l.name)).toEqual(['Backlog'])
    expect(template.lanes.filter((l) => l.flowKey === third).every((l) => l.parentKey === null)).toBe(true)
    // The initiatives flow is captured too: its sections are the board's own, in order.
    const initiatives = template.flows[0]
    expect(template.lanes.filter((l) => l.flowKey === initiatives.key).map((l) => l.name)).toEqual([
      'Committed',
      'In Progress',
      'Done',
    ])
  })

  it('captures only the initiatives flow for a program, which makes no cards', () => {
    const program = s.boards.find((b) => b.id === 'b-portfolio')!
    const template = templateFromBoard('t-program', 'Program flow', program, s.lanes, s.flows)
    expect(template.band).toBe('program')
    expect(template.flows.map((f) => f.kind)).toEqual(['initiatives'])
    expect(template.lanes.every((l) => l.flowKey === template.flows[0].key)).toBe(true)
    // A program has no card settings of its own to carry.
    expect(template.defaultCardTypeId).toBeUndefined()
    expect(template.wipEnforcement).toBeUndefined()
  })

  it('mints one board flow per template flow, each lane under its own root', () => {
    const atlas = s.boards.find((b) => b.id === 'b-atlas')!
    const flowsWithMark = s.flows.map((f) => (f.id === flow(s.flows, 'b-atlas') ? { ...f, color: '#f43f5e', icon: 'rocket' } : f))
    const escalations: BoardFlow = { id: 'f-escalations', boardId: 'b-atlas', kind: 'cards', name: 'Escalations', order: 2 }
    const lanes = [
      ...s.lanes,
      { id: 'l-escalations', boardId: 'b-atlas', parentId: null, order: 0, name: '', flowId: 'f-escalations', orientation: 'columns' as const },
      { id: 'l-escalations-backlog', boardId: 'b-atlas', parentId: 'l-escalations', order: 0, name: 'Backlog', flowId: 'f-escalations', stage: 'backlog' as const },
    ]
    const template = templateFromBoard('t-two', 'Two flows', atlas, lanes, [...flowsWithMark, escalations])

    let n = 0
    const built = lanesFromTemplate(template, 'b-new', () => `id${++n}`)
    expect(built.flows.map((f) => f.name)).toEqual(['Initiatives', 'Cards', 'Support', 'Escalations'])
    expect(built.flows.find((f) => f.name === 'Cards')).toMatchObject({ color: '#f43f5e', icon: 'rocket' })
    const roots = built.lanes.filter((l) => l.parentId === null)
    expect(roots).toHaveLength(4)
    // Every lane's nearest root is a root of its own flow: the trees never mix.
    const rootOf = (id: string) => {
      let cur = built.lanes.find((l) => l.id === id)
      while (cur?.parentId) cur = built.lanes.find((l) => l.id === cur!.parentId)
      return cur
    }
    for (const lane of built.lanes) expect(rootOf(lane.id)?.flowId).toBe(lane.flowId)
    // And the template is untouched, so it can be used again.
    expect(template.flows).toHaveLength(4)
  })

  it('adds, names, moves and removes a cards flow — and never the initiatives flow', () => {
    const one = BUILT_IN_TEMPLATES[0]
    const initiativesKey = one.flows.find((f) => f.kind === 'initiatives')!.key
    const added = templateAddFlow(one)
    expect(added.flows.map((f) => f.name)).toEqual(['Initiatives', 'Cards', 'Cards 2'])
    expect(added.lanes.filter((l) => l.flowKey === added.key).map((l) => l.stage)).toEqual([
      'committed',
      'inProgress',
      'done',
    ])
    // Keys are unique across the whole template, not just inside the new flow.
    expect(new Set(added.lanes.map((l) => l.key)).size).toBe(added.lanes.length)

    const named = { ...one, flows: templateRenameFlow({ ...one, flows: added.flows }, added.key, 'Support'), lanes: added.lanes }
    expect(named.flows.find((f) => f.key === added.key)?.name).toBe('Support')

    // Moving a cards flow stays below the initiatives flow, which keeps its place.
    const moved = templateMoveFlow(named, added.key, -1)
    expect(moved.map((f) => f.name)).toEqual(['Initiatives', 'Support', 'Cards'])
    expect(moved.map((f) => f.order)).toEqual([0, 1, 2])
    // The initiatives flow is never moved or renamed: it is the organisation's shape.
    expect(templateMoveFlow(one, initiativesKey, 1)).toEqual(one.flows)
    expect(templateRenameFlow(one, initiativesKey, 'Outcomes')).toEqual(one.flows)
    expect(templateRenameLane(one, one.lanes.find((l) => l.flowKey === initiativesKey)!.key, 'Ideas')).toEqual(one.lanes)

    const removed = templateRemoveFlow({ ...named, flows: moved }, added.key)!
    expect(removed.flows.map((f) => f.name)).toEqual(['Initiatives', 'Cards'])
    expect(removed.lanes.some((l) => l.flowKey === added.key)).toBe(false)

    // A template keeps its initiatives flow and at least one cards flow.
    expect(canRemoveTemplateFlow(one, one.flows[0].key)).toBe(false)
    expect(canRemoveTemplateFlow(one, initiativesKey)).toBe(false)
    expect(templateRemoveFlow(one, one.flows[0].key)).toBeNull()
    expect(templateRemoveFlow(one, initiativesKey)).toBeNull()
  })
})

describe('giving a template the initiatives flow', () => {
  const bare = {
    id: 't-bare',
    name: 'Bare',
    band: 'team' as const,
    flows: [{ key: 'f0', kind: 'cards' as const, name: 'Cards', order: 0 }],
    lanes: [
      { key: 'k0', flowKey: 'f0', parentKey: null, order: 0, name: 'Backlog', stage: 'backlog' as const },
    ],
  }

  it('adds the four typed sections once, and is idempotent', () => {
    const once = withInitiatives(bare)
    expect(once.flows.map((f) => f.kind)).toEqual(['initiatives', 'cards'])
    expect(once.lanes.filter((l) => l.flowKey === once.flows[0].key).map((l) => l.name)).toEqual([
      'Committed',
      'In Progress',
      'Done',
    ])
    expect(once.lanes.filter((l) => l.flowKey === once.flows[0].key).every((l) => l.parentKey === null)).toBe(true)
    // Keys are minted around the template's own, so nothing collides.
    expect(new Set(once.lanes.map((l) => l.key)).size).toBe(once.lanes.length)
    // A template that already names one is returned untouched, so migration repeated is safe.
    expect(withInitiatives(once)).toBe(once)
  })

  it('fixes the section names and leaves their cells to the designer', () => {
    const t = withInitiatives(bare)
    const initiatives = t.flows.find((flow) => flow.kind === 'initiatives')!
    const section = t.lanes.find((l) => l.flowKey === initiatives.key && l.stage === 'committed')!
    expect(templateLaneIsSection(t, section.key)).toBe(true)
    // The standard words are not the team's to rename…
    expect(templateRenameLane(t, section.key, 'Ideas')).toEqual(t.lanes)
    // …but the cells they split into are.
    const split = { ...t, lanes: templateSplitLane(t, section.key, 'columns', (() => {
      let n = 0
      return () => `new${++n}`
    })()) }
    const cell = split.lanes.find((l) => l.parentKey === section.key)!
    expect(templateLaneIsSection(split, cell.key)).toBe(false)
    expect(templateRenameLane(split, cell.key, 'Ideas').find((l) => l.key === cell.key)?.name).toBe('Ideas')
  })
})

describe('duplicating a board', () => {
  const s = createFixture()
  const keys = () => {
    let n = 0
    return () => `new${++n}`
  }
  /** One flow's design, flattened: name, stage, WIP limit and orientation, in order. */
  const shape = (lanes: Lane[], flowId: string) => {
    const root = rootLane(lanes, flowId)
    const out: string[] = []
    const walk = (id: string, depth: number) => {
      for (const child of childrenOf(lanes, id)) {
        out.push(`${depth}:${child.name}:${child.stage ?? ''}:${child.wipLimit ?? ''}:${child.orientation ?? ''}`)
        walk(child.id, depth + 1)
      }
    }
    if (root) walk(root.id, 0)
    return out
  }

  it('gives a copied board’s cells their own exit criterion ids', () => {
    const atlas = s.boards.find((b) => b.id === 'b-atlas')!
    const source = s.lanes.find((l) => l.boardId === atlas.id && l.parentId !== null)!
    const lanes = s.lanes.map((l) => (l.id === source.id ? { ...l, exitCriteria: [{ id: 'k1', text: 'Reviewed' }, { id: 'k2', text: 'Paid' }] } : l))
    const uid = keys()
    const first = duplicateBoard(atlas, lanes, s.flows, uid)
    const second = duplicateBoard(atlas, lanes, s.flows, uid)
    const copied = (out: typeof first) => out.lanes.find((l) => l.exitCriteria)!.exitCriteria!
    expect(copied(first).map((c) => c.text)).toEqual(['Reviewed', 'Paid'])
    const ids = [...copied(first), ...copied(second)].map((c) => c.id)
    expect(ids).toHaveLength(4)
    expect(new Set([...ids, 'k1', 'k2']).size).toBe(6)
  })

  it('copies the design with fresh ids, sharing nothing with the original', () => {
    const atlas = s.boards.find((b) => b.id === 'b-atlas')!
    const { board, lanes, flows } = duplicateBoard(atlas, s.lanes, s.flows, keys())

    expect(board.id).not.toBe(atlas.id)
    expect(board.name).toBe('Team Atlas copy')
    expect(board.band).toBe('team')
    // A copy is a live board, whatever the original was.
    expect('archived' in board).toBe(false)

    // Every lane is fresh, unique, and points *within* the copy.
    const originals = new Set(s.lanes.filter((l) => l.boardId === atlas.id).map((l) => l.id))
    expect(lanes.every((l) => l.boardId === board.id)).toBe(true)
    expect(lanes.some((l) => originals.has(l.id))).toBe(false)
    expect(new Set(lanes.map((l) => l.id)).size).toBe(lanes.length)
    expect(lanes.every((l) => l.parentId === null || lanes.some((x) => x.id === l.parentId))).toBe(true)

    // Every flow comes across intact…
    const copyCards = flow(flows, board.id, 'cards')
    const copyInitiatives = flow(flows, board.id, 'initiatives')
    expect(shape(lanes, copyCards)).toEqual(shape(s.lanes, flow(s.flows, atlas.id, 'cards')))
    expect(shape(lanes, copyInitiatives)).toEqual(shape(s.lanes, flow(s.flows, atlas.id, 'initiatives')))
    // …including a split and a WIP limit.
    expect(shape(lanes, copyCards)).toContain('1:Dev:::')
    expect(shape(lanes, copyCards)).toContain('0:Committed:committed:1:')
    // Every tree, not one — the copy keeps the flows independent, and names them with its own ids.
    expect(lanes.filter((l) => l.parentId === null).map((l) => l.flowId).sort()).toEqual(
      flows.map((f) => f.id).sort(),
    )
    expect(flows.every((f) => f.boardId === board.id)).toBe(true)
  })

  it('carries the settings and links, and takes a name', () => {
    const portfolio = s.boards.find((b) => b.id === 'b-portfolio')!
    const copy = duplicateBoard(portfolio, s.lanes, s.flows, keys(), '  Value stream two  ')
    expect(copy.board.name).toBe('Value stream two')
    expect(copy.board.linkedWorkflows).toEqual(portfolio.linkedWorkflows)
    expect(copy.board.linkedWorkflows).not.toBe(portfolio.linkedWorkflows) // a copy, not the same array

    // A board with no links stays without them.
    const atlas = s.boards.find((b) => b.id === 'b-atlas')!
    expect('linkedWorkflows' in duplicateBoard(atlas, s.lanes, s.flows, keys()).board).toBe(false)
  })
})

describe('retyping an item', () => {
  const s = createFixture()
  const types = s.issueTypes
  const initiative = s.items.find((i) => i.id === 'init-signup')!
  const card = s.items.find((i) => i.id === 'st-sso')!

  it('refuses to move an item into or out of the reserved Initiative type', () => {
    // An initiative is defined by its type, and the initiatives workflow reads it.
    expect(canRetype(initiative, 't-bug', types)).toBe(false)
    expect(canRetype(initiative, 't-initiative', types)).toBe(false)
    // And the type is not a card type, so nothing becomes one.
    expect(canRetype(card, 't-initiative', types)).toBe(false)
    // Everything else retypes as before.
    expect(canRetype(card, 't-bug', types)).toBe(true)
  })
})

describe('editing a template’s design', () => {
  const scrum = () => createFixture().boardTemplates.find((t) => t.id === 'tpl-scrum')!
  const initiativesKeyOf = (t: BoardTemplate) => t.flows.find((f) => f.kind === 'initiatives')!.key
  /** Fresh keys, as the editor mints them. */
  const keys = () => {
    let n = 0
    return () => `new${++n}`
  }
  const childNames = (lanes: TemplateLane[], parentKey: string) =>
    templateChildren({ ...scrum(), lanes }, parentKey).map((l) => l.name)

  it('splits a leaf into columns or rows, and adds to an existing split', () => {
    const t = scrum()
    const split = templateSplitLane(t, 'k2', 'columns', keys())
    expect(childNames(split, 'k2')).toEqual(['Column 1', 'Column 2'])
    expect(split.find((l) => l.key === 'k2')?.orientation).toBe('columns')

    const rows = templateSplitLane(t, 'k2', 'rows', keys())
    expect(childNames(rows, 'k2')).toEqual(['Row 1', 'Row 2'])

    // A container gains a lane…
    expect(childNames(templateAddLane(t, 'k1', keys()), 'k1')).toEqual([
      'Backlog Refinement',
      'Current Sprint',
      'Column 3',
    ])
    // …and only a leaf splits.
    expect(templateSplitLane(t, 'k1', 'columns', keys())).toEqual(t.lanes)
  })

  it('renames, sets WIP and policy, and flips orientation', () => {
    const t = scrum()
    expect(templateRenameLane(t, 'k5', 'Doing').find((l) => l.key === 'k5')?.name).toBe('Doing')
    // A typed column's name is the team's own: rename the label, and the stage is untouched —
    // the template names its own flow ('Ready to Start' is a Not Started column already).
    expect(templateRenameLane(t, 'k4', 'In flight').find((l) => l.key === 'k4')).toMatchObject({
      name: 'In flight',
      stage: 'inProgress',
      parentKey: null,
    })
    expect(templateSetLaneWip(t, 'k5', 2).find((l) => l.key === 'k5')?.wipLimit).toBe(2)
    expect(templateSetLaneWip(t, 'k5', undefined).find((l) => l.key === 'k5')?.wipLimit).toBeUndefined()
    expect(templateSetLanePolicy(t, 'k5', 'One at a time.').find((l) => l.key === 'k5')?.description).toBe(
      'One at a time.',
    )
    expect(templateSetOrientation(t, 'k4', 'rows').find((l) => l.key === 'k4')?.orientation).toBe('rows')
  })

  it('defaults Committed to Queue, marks either kind, inherits down the tree, and refuses initiatives lanes', () => {
    const t = scrum()
    const cardsFlow = t.flows.find((f) => f.kind === 'cards')!
    const top = templateChildren(t, null, cardsFlow.key)
    expect(top.map((l) => effectiveTemplateLaneKind(t, l.key))).toEqual(['queue', 'active', 'active'])
    const sections = templateChildren(t, null, initiativesKeyOf(t))
    expect(sections.map((l) => effectiveTemplateLaneKind(t, l.key))).toEqual(['active', 'active', 'active'])

    // k4 ('In Progress') is a container; its children carry no mark of their own and default Active.
    const kids = templateChildren(t, 'k4').map((l) => l.key)
    expect(kids.length).toBeGreaterThan(0)
    expect(effectiveTemplateLaneKind(t, kids[0])).toBe('active')

    // Marking the parent queues every unmarked descendant; one child marking itself Active
    // exempts only itself, and re-marking the parent re-reads on the rest.
    let marked = { ...t, lanes: templateSetLaneKind(t, 'k4', 'queue') }
    expect(marked.lanes.find((l) => l.key === 'k4')?.kind).toBe('queue')
    expect(kids.map((k) => effectiveTemplateLaneKind(marked, k))).toEqual(kids.map(() => 'queue'))
    marked = { ...marked, lanes: templateSetLaneKind(marked, kids[0], 'active') }
    expect(effectiveTemplateLaneKind(marked, kids[0])).toBe('active')
    expect(effectiveTemplateLaneKind(marked, kids[1])).toBe('queue')
    marked = { ...marked, lanes: templateSetLaneKind(marked, 'k4', 'active') }
    expect(effectiveTemplateLaneKind(marked, kids[1])).toBe('active')
    expect(effectiveTemplateLaneKind(marked, kids[0])).toBe('active')

    // The initiatives flow's lanes carry no mark, in the template as on the board.
    const section = t.lanes.find(
      (l) => l.parentKey === null && t.flows.find((f) => f.key === l.flowKey)?.kind === 'initiatives',
    )!
    expect(templateSetLaneKind(t, section.key, 'queue')).toEqual(t.lanes)
  })

  it('carries the lane kind from a template to a board and back', () => {
    const t = scrum()
    const marked = { ...t, lanes: templateSetLaneKind(t, 'k1', 'queue') }
    let n = 0
    const { flows, lanes } = lanesFromTemplate(marked, 'b-atlas', () => `id${++n}`)
    expect(lanes.find((l) => l.name === 'Ready to Start')?.kind).toBe('queue')

    const board = createFixture().boards.find((b) => b.id === 'b-atlas')!
    const back = templateFromBoard('t-back', 'Back', board, lanes, flows)
    expect(back.lanes.find((l) => l.name === 'Ready to Start')?.kind).toBe('queue')
  })

  it('knows which lanes are rows of a stack and which are columns beside their siblings', () => {
    const t = scrum()
    // Top-level typed columns sit in the root's arrangement, which is columns.
    expect(templateLaneIsRow(t, 'k1')).toBe(false)
    // 'Ready to Start' is an explicit split of columns, so its children are columns.
    expect(templateLaneIsRow(t, 'k2')).toBe(false)
    expect(templateLaneIsRow(t, 'k5')).toBe(false)

    // A cell split into rows: the two new lanes are rows of that stack…
    const rows = { ...t, lanes: templateSplitLane(t, 'k2', 'rows', keys()) }
    expect(childNames(rows.lanes, 'k2')).toEqual(['Row 1', 'Row 2'])
    expect(rows.lanes.filter((l) => l.parentKey === 'k2').map((l) => templateLaneIsRow(rows, l.key))).toEqual([true, true])

    // …and flipping a split flips the answer for its children, never for itself.
    const flipped = { ...t, lanes: templateSetOrientation(t, 'k1', 'rows') }
    expect(templateLaneIsRow(flipped, 'k2')).toBe(true)
    expect(templateLaneIsRow(flipped, 'k1')).toBe(false)
    // A lane that is not there is not a row — the editor asks this while lanes come and go.
    expect(templateLaneIsRow(t, 'nope')).toBe(false)
  })

  it('reorders sub-lanes within their parent, and leaves the columns fixed', () => {
    const t = scrum()
    expect(childNames(templateMoveLane(t, 'k5', 1), 'k4')).toEqual(['Ready for Review', 'Working on', 'Review'])
    // Already first, and already last: no-ops.
    expect(childNames(templateMoveLane(t, 'k5', -1), 'k4')).toEqual(['Working on', 'Ready for Review', 'Review'])
    expect(childNames(templateMoveLane(t, 'k7', 1), 'k4')).toEqual(['Working on', 'Ready for Review', 'Review'])
    // Top-level columns are fixed in place, as on a board.
    expect(templateMoveLane(t, 'k0', 1)).toEqual(t.lanes)
  })

  it('removes a sub-lane and its subtree, renumbering the rest', () => {
    const t = scrum()
    const next = templateRemoveLane(t, 'k6')
    expect(childNames(next, 'k4')).toEqual(['Working on', 'Review'])
    expect(templateChildren({ ...t, lanes: next }, 'k4').map((l) => l.order)).toEqual([0, 1])

    // A container takes its whole subtree with it — via a sub-lane that has one.
    const nested = templateSplitLane(t, 'k5', 'rows', keys())
    const withoutWorkingOn = templateRemoveLane({ ...t, lanes: nested }, 'k5')
    expect(withoutWorkingOn.some((l) => l.key === 'k5' || l.key === 'new1' || l.key === 'new2')).toBe(false)
    // A top-level column stays, split or not.
    expect(templateRemoveLane(t, 'k0')).toEqual(t.lanes)
    expect(templateRemoveLane(t, 'k4')).toEqual(t.lanes)
  })

  it('keeps every key unique through the edits', () => {
    const next = templateSplitLane(scrum(), 'k0', 'rows', keys())
    expect(new Set(next.map((l) => l.key)).size).toBe(next.length)
  })

  it('inserts a sub-lane after a sibling, renumbering the rest', () => {
    const t = scrum()
    const next = templateInsertLaneAfter(t, 'k5', keys())
    expect(childNames(next, 'k4')).toEqual(['Working on', 'Column 4', 'Ready for Review', 'Review'])
    expect(templateChildren({ ...t, lanes: next }, 'k4').map((l) => l.order)).toEqual([0, 1, 2, 3])
    // A typed (top-level) column refuses, exactly as the board refuses.
    expect(templateInsertLaneAfter(t, 'k0', keys())).toEqual(t.lanes)
  })

  it('duplicates a sub-lane and its subtree as "copy"', () => {
    const t = scrum()
    expect(childNames(templateDuplicateLane(t, 'k5', keys()), 'k4')).toEqual([
      'Working on',
      'Working on copy',
      'Ready for Review',
      'Review',
    ])
    // A nested split comes across whole, under fresh keys.
    const nested = templateSplitLane(t, 'k5', 'rows', keys())
    expect(childNames(templateDuplicateLane({ ...t, lanes: nested }, 'new1', keys()), 'k5')).toEqual([
      'Row 1',
      'Row 1 copy',
      'Row 2',
    ])
    // A typed (top-level) column refuses, exactly as the board refuses.
    expect(templateDuplicateLane(t, 'k4', keys())).toEqual(t.lanes)
  })

  it('folds a split left with one child, exactly as the board folds it', () => {
    const t = scrum()
    const once = templateRemoveLane(t, 'k7')
    const twice = templateRemoveLane({ ...t, lanes: once }, 'k6')
    // Two removals leave one child, and that is not a split: the last child folds
    // away and the parent becomes the cell its (would-be) cards live in.
    expect(childNames(twice, 'k4')).toEqual([])
    expect(twice.some((l) => l.key === 'k5')).toBe(false) // the folded child is gone
    expect(twice.some((l) => l.key === 'k4')).toBe(true) // the parent stays, now a cell
  })
})

describe('initiativeRanks — a section reads every initiative whose rollup put it there', () => {
  const INIT = 't-initiative'
  const STORY = 't-story'
  const types = [
    { id: INIT, name: 'Initiative', color: '#6366f1' },
    { id: STORY, name: 'Story', color: '#64748b' },
  ]
  const lane = (id: string, flowId: string, patch: Partial<Lane> = {}): Lane => ({
    id,
    boardId: 'b-mine',
    parentId: null,
    order: 0,
    name: id,
    flowId,
    ...patch,
  })
  // Two independent lane trees, as every board has: the cards flow the work sits in,
  // and the initiatives flow it rolls up through.
  const mineFlows: BoardFlow[] = [
    { id: 'flow-cards', boardId: 'b-mine', kind: 'cards', name: 'Cards', order: 0 },
    { id: 'flow-initiatives', boardId: 'b-mine', kind: 'initiatives', name: 'Initiatives', order: 0 },
  ]
  const lanes: Lane[] = [
    lane('cards-root', 'flow-cards'),
    lane('cards-backlog', 'flow-cards', { parentId: 'cards-root', name: 'Backlog', stage: 'backlog' }),
    lane('cards-ns', 'flow-cards', { parentId: 'cards-root', order: 1, name: 'Not Started', stage: 'notStarted' }),
    lane('init-root', 'flow-initiatives'),
    lane('sec-backlog', 'flow-initiatives', { parentId: 'init-root', name: 'Backlog', stage: 'backlog' }),
    lane('sec-ns', 'flow-initiatives', { parentId: 'init-root', order: 1, name: 'Not Started', stage: 'notStarted' }),
  ]
  const item = (id: string, typeId: string) => ({ id, title: id, typeId, createdAt: 0 })
  const edge = (from: string, to: string) => ({ id: `e-${from}-${to}`, kind: 'decomposition' as const, from, to })
  let seq = 0
  const at = (itemId: string, laneId: string) => ({ id: `pl-${++seq}`, itemId, boardId: 'b-mine', laneId })
  /** An initiative, the card below it, and where each of them sits. */
  const graphOf = (items: ReturnType<typeof item>[], edges: ReturnType<typeof edge>[], placements: ReturnType<typeof at>[]) =>
    ({ items, edges, links: [], placements, lanes })
  /** What a cell of a section reads, top to bottom. */
  const rankOf = (g: ReturnType<typeof graphOf>, sectionId: string, cellId: string) =>
    (initiativeRanks(g, 'b-mine', sectionId, boardInitiatives(g, 'b-mine', types), mineFlows).get(cellId) ?? []).map((i) => i.id)

  it('reads an initiative in the section its rollup names, not the cell its placement still holds', () => {
    // Arranged in Backlog, and its only card is in Backlog too — so the arrangement is honest.
    const arranged = graphOf([item('ini', INIT), item('card', STORY)], [edge('ini', 'card')], [at('ini', 'sec-backlog'), at('card', 'cards-backlog')])
    expect(rollupOf('ini', arranged).bucket).toBe('backlog')
    expect(rankOf(arranged, 'sec-backlog', 'sec-backlog')).toEqual(['ini'])

    // The card moves to Not Started. The initiative belongs to Not Started now, but its
    // placement still names the Backlog cell — a cell the new section does not hold. Reading
    // the placement alone left it in no cell of any section: it vanished from the flow.
    const moved = graphOf([item('ini', INIT), item('card', STORY)], [edge('ini', 'card')], [at('ini', 'sec-backlog'), at('card', 'cards-ns')])
    expect(rollupOf('ini', moved).bucket).toBe('notStarted')
    expect(rankOf(moved, 'sec-ns', 'sec-ns')).toEqual(['ini'])
    // The placement still names the old cell — nothing at all names the new one, which is why
    // reading placements could only ever find an initiative in the section it had left.
    expect(placementsInOrder(moved.placements, 'sec-ns')).toEqual([])
    // It reads in the cell the rollup falls back to, and in the section it belongs to only.
    expect(initiativeCellOf('ini', 'b-mine', moved, mineFlows)).toEqual({ sectionId: 'sec-ns', cellId: 'sec-ns' })
    expect(rankOf(moved, 'sec-backlog', 'sec-backlog')).toEqual([])
  })

  it('keeps the arrangement — a placed initiative holds its rank, an arrival goes last', () => {
    // `a` was arranged in the cell it reads in; `b` still names the Backlog cell. Board order
    // puts `b` first, so page order cannot be what decides the rank.
    const g = graphOf(
      [item('a', INIT), item('b', INIT), item('card-a', STORY), item('card-b', STORY)],
      [edge('a', 'card-a'), edge('b', 'card-b')],
      [at('b', 'sec-backlog'), at('a', 'sec-ns'), at('card-b', 'cards-ns'), at('card-a', 'cards-ns')],
    )
    expect(boardInitiatives(g, 'b-mine', types).map((i) => i.id)).toEqual(['b', 'a'])
    expect(rollupOf('a', g).bucket).toBe('notStarted')
    expect(rankOf(g, 'sec-ns', 'sec-ns')).toEqual(['a', 'b'])
  })

  it('reads the same ranks from a shared BoardModel, without rescanning per initiative', () => {
    const g = graphOf(
      [item('a', INIT), item('b', INIT), item('card-a', STORY), item('card-b', STORY)],
      [edge('a', 'card-a'), edge('b', 'card-b')],
      [at('b', 'sec-backlog'), at('a', 'sec-ns'), at('card-b', 'cards-ns'), at('card-a', 'cards-ns')],
    )
    const model = buildBoardModel(g)
    const initiatives = boardInitiatives(g, 'b-mine', types)
    const direct = initiativeRanks(g, 'b-mine', 'sec-ns', initiatives, mineFlows)
    const shared = initiativeRanks(g, 'b-mine', 'sec-ns', initiatives, mineFlows, model)
    expect([...shared.get('sec-ns')!].map((i) => i.id)).toEqual([...direct.get('sec-ns')!].map((i) => i.id))
  })
})
describe('boardInitiatives — the one set every initiative surface reads', () => {
  const INIT = 't-initiative'
  const STORY = 't-story'
  const types = [
    { id: INIT, name: 'Initiative', color: '#6366f1' },
    { id: STORY, name: 'Story', color: '#64748b' },
  ]
  const item = (id: string, typeId: string, patch: Record<string, unknown> = {}) =>
    ({ id, title: id, typeId, createdAt: 0, ...patch })
  const edge = (from: string, to: string) => ({ id: `e-${from}-${to}`, kind: 'decomposition' as const, from, to })
  let placementSeq = 0
  const graphOf = (items: ReturnType<typeof item>[], edges: ReturnType<typeof edge>[] = [], placements: Array<{ itemId: string; boardId: string; laneId: string }> = []) =>
    ({ items, edges, links: [], placements: placements.map((p) => ({ ...p, id: `pl-${++placementSeq}` })), lanes: [] })
  const on = (itemId: string, boardId = 'b-mine') => ({ itemId, boardId, laneId: 'lane-x' })

  it('keeps only Initiative-type items placed on the board, and never archived ones', () => {
    const g = graphOf(
      [item('a', INIT), item('c', STORY), item('d', INIT, { archived: true })],
      [],
      [on('a'), on('c'), on('d')],
    )
    expect(boardInitiatives(g, 'b-mine', types).map((i) => i.id)).toEqual(['a'])
  })

  it('draws an initiative whose parent sits on the same board — a parent is a hierarchy edit, not a way off the board', () => {
    const g = graphOf(
      [item('parent', INIT), item('child', INIT)],
      [edge('parent', 'child')],
      [on('parent'), on('child')],
    )
    expect(boardInitiatives(g, 'b-mine', types).map((i) => i.id)).toEqual(['parent', 'child'])
  })

  it('an initiative parented from another board is still top-level here', () => {
    const g = graphOf(
      [item('mgr', INIT), item('team', INIT)],
      [edge('mgr', 'team')],
      [on('mgr', 'b-other'), on('team')],
    )
    expect(boardInitiatives(g, 'b-mine', types).map((i) => i.id)).toEqual(['team'])
  })

  it('follows placement order — the order the board itself keeps', () => {
    const g = graphOf(
      [item('a', INIT), item('b', INIT)],
      [],
      [on('b'), on('a')],
    )
    expect(boardInitiatives(g, 'b-mine', types).map((i) => i.id)).toEqual(['b', 'a'])
  })

  it('with no Initiative type, having decomposition children stands in', () => {
    const g = graphOf(
      [item('parent', STORY), item('leaf', STORY), item('childless', STORY)],
      [edge('parent', 'leaf')],
      [on('parent'), on('leaf'), on('childless')],
    )
    expect(boardInitiatives(g, 'b-mine', [{ id: STORY, name: 'Story', color: '#64748b' }]).map((i) => i.id)).toEqual(['parent'])
  })
})

describe('why an item cannot take a parent', () => {
  const s = createFixture()
  const graph = { items: s.items, edges: s.edges, links: s.links, placements: s.placements, lanes: s.lanes }

  it('names the objective that keeps a mapped initiative at the top', () => {
    // Activation serves an objective, so it stays a root even though a parent is otherwise valid.
    expect(parentRefusal('init-activation', null, graph, s.issueTypes)).toBe('serves_objective')
    expect(parentRefusal('init-activation', 'init-growth', graph, s.issueTypes)).toBe('serves_objective')
    expect(canSetParent('init-activation', 'init-growth', graph, s.issueTypes)).toBe(false)
  })

  it('refuses a discovery option as a child or as a parent', () => {
    // st-ratelimit sits in Team Nova's discovery Ideas cell.
    expect(parentRefusal('st-ratelimit', null, graph, s.issueTypes)).toBe('discovery')
    expect(canSetParent('st-ratelimit', 'init-identity', graph, s.issueTypes)).toBe(false)
    // A stale initiative placed in discovery is not offered as another item's parent either.
    const ideas = s.lanes.find((lane) => lane.boardId === 'b-nova' && lane.stage === 'ideas')!
    const staleGraph = {
      ...graph,
      placements: [
        ...graph.placements,
        { id: 'p-stale-discovery-init', boardId: 'b-nova', itemId: 'init-growth', laneId: ideas.id, rank: 0 },
      ],
    }
    expect(parentRefusal('st-signup-form', 'init-growth', staleGraph, s.issueTypes)).toBe('discovery')
    expect(canSetParent('st-signup-form', 'init-growth', staleGraph, s.issueTypes)).toBe(false)
  })

  it('still lets an unmapped initiative roll up, and refuses the rest for their own reasons', () => {
    expect(parentRefusal('init-growth', 'init-efficiency', graph, s.issueTypes)).toBeUndefined()
    expect(parentRefusal('init-growth', 'init-growth', graph, s.issueTypes)).toBe('self')
    expect(parentRefusal('init-growth', 'st-signup-form', graph, s.issueTypes)).toBe('not_initiative')
    // A parent is never below the child already: that would close a loop.
    expect(parentRefusal('init-activation', 'init-growth', graph, s.issueTypes)).toBe('serves_objective')
    expect(parentRefusal('init-growth', 'init-onboarding', graph, s.issueTypes)).toBe('cycle')
  })
})
