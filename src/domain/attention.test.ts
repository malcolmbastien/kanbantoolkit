import { describe, expect, it } from 'vitest'
import { ATTENTION_TILES, attentionSignals, boardAttention, linkedBoardAttention, orderRows } from './attention'
import type { Graph } from './derive'
import { STALE_AFTER_DAYS } from './filters'
import type { Board, BoardFlow, Edge, IssueType, Item, Lane, Placement, Stage } from './types'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 9, 17, 12)

const card = (id: string, patch: Partial<Item> = {}): Item => ({
  id,
  title: id,
  typeId: 't-story',
  createdAt: NOW - 60 * DAY,
  ...patch,
})

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

const CARDS = 'f-cards'
const INIT = 'f-initiatives'
/** A board's two flows, in the shape the model now names a tree with. */
const flows = (boardId = 'b'): BoardFlow[] => [
  { id: CARDS, boardId, kind: 'cards', name: 'Cards', order: 0 },
  { id: INIT, boardId, kind: 'initiatives', name: 'Initiatives', order: 0 },
]

const lane = (id: string, stage: Stage, boardId = 'b', flowId = CARDS): Lane => ({
  id,
  boardId,
  parentId: `root-${boardId}`,
  order: 0,
  name: `${stage} lane`,
  stage,
  flowId,
})

const root = (boardId = 'b', flowId = CARDS): Lane => ({
  id: `root-${boardId}`,
  boardId,
  parentId: null,
  order: 0,
  name: '',
  flowId,
})

const at = (itemId: string, laneId: string, enteredAt?: number, boardId = 'b'): Placement => ({
  id: `p-${boardId}-${itemId}`,
  boardId,
  itemId,
  laneId,
  ...(enteredAt !== undefined ? { laneEnteredAt: enteredAt } : {}),
})

/** A board with one cell per stage, plus whatever the caller adds. */
function cardsBoard(items: Item[], placements: Placement[], lanes: Lane[] = []): Graph {
  return {
    items,
    edges: [],
    links: [],
    placements,
    lanes: [
      root(),
      lane('backlog', 'backlog'),
      lane('ns', 'notStarted'),
      lane('ip', 'inProgress'),
      lane('done', 'done'),
      ...lanes,
    ],
  }
}

describe('board attention on a cards board', () => {
  it('reads every signal from the work itself, and counts each one once', () => {
    const items = [
      // Everything at once: late, stuck, and with no owner.
      card('a', { dueDate: '2026-10-10' }),
      // Nothing to say about this one.
      card('b', { assignees: ['u-1'], priority: 'high', dueDate: '2026-12-01' }),
      // Finished work is not attention.
      card('c', { dueDate: '2026-10-01' }),
      // Filed away, so off the board.
      card('d', { archived: true, archivedAt: NOW - DAY }),
      // Backlog: uncommitted, so neither stale nor unowned.
      card('e'),
      // A hard stop somebody set, and its reason.
      card('blocked', { assignees: ['u-1'], blocked: true, blockedReason: 'Waiting on legal' }),
      // Waiting on another item that is not done.
      card('waits', { assignees: ['u-1'] }),
      card('dep', { assignees: ['u-1'] }),
      // Due inside the week, but not yet late.
      card('soon', { assignees: ['u-1'], dueDate: iso(NOW + 3 * DAY) }),
      // A planned start that passed before the work began, in Backlog.
      card('late', { assignees: ['u-1'], targetStartDate: iso(NOW - 5 * DAY) }),
      // A planned start that passed after the work began: late, but no longer "has not started".
      card('lateStarted', { assignees: ['u-1'], targetStartDate: iso(NOW - 5 * DAY) }),
    ]
    const graph = cardsBoard(
      items,
      [
        at('a', 'ip', NOW - STALE_AFTER_DAYS * DAY),
        at('b', 'ip', NOW - DAY),
        at('c', 'done', NOW - 30 * DAY),
        at('d', 'ip', NOW - 30 * DAY),
        at('e', 'backlog', NOW - 30 * DAY),
        at('blocked', 'ip', NOW - DAY),
        at('waits', 'ip', NOW - DAY),
        at('dep', 'ns', NOW - DAY),
        at('soon', 'ip', NOW - DAY),
        at('late', 'backlog', NOW - 2 * DAY),
        at('lateStarted', 'ip', NOW - DAY),
      ],
    )
    // `from` is the item depended upon, `to` the one that waits.
    graph.links = [{ id: 'l1', from: 'dep', to: 'waits' }]

    const attention = boardAttention(graph, 'b', [], flows(), { now: NOW })
    expect(attention.population).toBe('cards')
    expect(attention.rows.map((r) => r.item.id)).toEqual([
      'a',
      'late',
      'blocked',
      'soon',
      'waits',
      'b',
      'e',
      'dep',
      'lateStarted',
    ])
    expect(attention.counts).toEqual({
      blocked: 1,
      waiting: 1,
      overdue: 1,
      dueSoon: 1,
      lateSubtask: 0,
      lateStart: 1,
      stale: 1,
      unassigned: 1,
    })
    expect(attention.rows.find((r) => r.item.id === 'e')?.signals).toEqual([])

    const a = attention.rows.find((r) => r.item.id === 'a')!
    expect(a.signals.map((s) => s.key)).toEqual(['overdue', 'stale', 'unassigned'])
    expect(a.status).toBe('inProgress lane')
    expect(a.ageDays).toBe(STALE_AFTER_DAYS)
    expect(a.signals.find((s) => s.key === 'overdue')).toMatchObject({
      tone: 'risk',
      why: "This card's due date (2026-10-10) has passed",
    })
    expect(a.signals.find((s) => s.key === 'stale')?.tone).toBe('watch')
    expect(a.signals.find((s) => s.key === 'stale')?.why).toContain(`${STALE_AFTER_DAYS}-day`)

    // A blocked card says why, and waiting is read from the link — never stored on the item.
    const blocked = attention.rows.find((r) => r.item.id === 'blocked')!
    expect(blocked.signals.map((s) => s.key)).toEqual(['blocked'])
    expect(blocked.signals[0].why).toContain('Waiting on legal')
    expect(blocked.signals[0].tone).toBe('risk')
    const waits = attention.rows.find((r) => r.item.id === 'waits')!
    expect(waits.signals.map((s) => s.key)).toEqual(['waiting'])
    expect(waits.signals[0].why).toBe('Waits on “dep” — not done yet')
    expect(waits.signals[0].refs).toEqual([{ id: 'dep', title: 'dep' }])

    // Due soon is the forward-looking half of the promise, and an overdue card never carries it.
    const soon = attention.rows.find((r) => r.item.id === 'soon')!
    expect(soon.signals.map((s) => s.key)).toEqual(['dueSoon'])
    expect(soon.signals[0].why).toContain('in 3 days')
    expect(attention.rows.find((r) => r.item.id === 'a')!.signals.map((s) => s.key)).not.toContain('dueSoon')

    // A slipped start only speaks while the board says the work has not begun.
    const late = attention.rows.find((r) => r.item.id === 'late')!
    expect(late.signals.map((s) => s.key)).toEqual(['lateStart'])
    expect(late.signals[0].why).toContain('passed')
    expect(attention.rows.find((r) => r.item.id === 'lateStarted')!.signals).toEqual([])

    // An item with no planned start says nothing about its start.
    expect(attention.rows.find((r) => r.item.id === 'dep')!.signals).toEqual([])

    // The clean row is still in the array — it is the population — but carries no chips.
    expect(attention.rows.find((r) => r.item.id === 'b')?.signals).toEqual([])
  })

  it('warns on the card when an open sub-task is past its due day, and counts it once', () => {
    const entry = (id: string, done: boolean, dueDate?: string) => ({ id, text: id, done, dueDate })
    const graph = cardsBoard(
      [
        card('a', {
          assignees: ['u'],
          checklist: [
            entry('late-1', false, iso(NOW - 3 * DAY)),
            entry('late-2', false, iso(NOW - DAY)),
            entry('ticked-late', true, iso(NOW - 9 * DAY)),
            entry('soon', false, iso(NOW + 2 * DAY)),
            entry('dateless', false),
          ],
        }),
        card('b', { assignees: ['u'], checklist: [entry('done-late', true, iso(NOW - 5 * DAY))] }),
      ],
      [at('a', 'ip'), at('b', 'ip')],
    )
    const attention = boardAttention(graph, 'b', [], flows(), { now: NOW })
    const a = attention.rows.find((r) => r.item.id === 'a')!
    expect(a.signals.map((s) => s.key)).toEqual(['lateSubtask'])
    expect(a.signals[0].label).toBe('2 late sub-tasks')
    expect(a.signals[0].why).toContain('past their due dates')
    expect(a.signals[0].tone).toBe('risk')
    expect(attention.rows.find((r) => r.item.id === 'b')!.signals).toEqual([])
    expect(attention.counts.lateSubtask).toBe(1)

    const single = cardsBoard(
      [card('one', { assignees: ['u'], checklist: [entry('wire the API', false, iso(NOW - DAY))] })],
      [at('one', 'ip')],
    )
    const signal = boardAttention(single, 'b', [], flows(), { now: NOW }).rows[0].signals[0]
    expect(signal.why).toContain('Sub-task “wire the API”')
    expect(signal.why).toContain('past its due date')
  })

  it('keeps discovery options to explicit and date-driven warnings only', () => {
    const idea = card('idea', {
      dueDate: iso(NOW - 3 * DAY),
      targetStartDate: iso(NOW - 5 * DAY),
      checklist: [{ id: 'c1', text: 'Confirm pricing interview', done: false, dueDate: iso(NOW - 2 * DAY) }],
      assignees: [],
    })
    const graph = cardsBoard([idea], [at('idea', 'ideas', NOW - STALE_AFTER_DAYS * 2 * DAY)])
    const signals = attentionSignals(idea, 'ideas', STALE_AFTER_DAYS * 2, NOW, graph)
    expect(signals.map((signal) => signal.key)).toEqual(['overdue', 'lateSubtask', 'lateStart'])
    expect(signals.some((signal) => signal.key === 'stale' || signal.key === 'unassigned')).toBe(false)
  })

  it('never calls a card stale without a stamp, and never pulls Backlog backwards', () => {
    const graph = cardsBoard(
      [card('old'), card('short'), card('unknown'), card('backlog')],
      [
        at('old', 'ip', NOW - STALE_AFTER_DAYS * DAY),
        at('short', 'ip', NOW - (STALE_AFTER_DAYS - 1) * DAY),
        at('unknown', 'ip'),
        at('backlog', 'backlog', NOW - 40 * DAY),
      ],
      [],
    )
    const stale = boardAttention(graph, 'b', [], flows(), { now: NOW }).rows.filter((r) => r.signals.some((s) => s.key === 'stale'))
    expect(stale.map((r) => r.item.id)).toEqual(['old'])
    expect(stale[0].ageDays).toBe(STALE_AFTER_DAYS)
  })

  it('judges overdue by the due date, and by nothing else', () => {
    const graph = cardsBoard(
      [card('late', { dueDate: '2026-10-16' }), card('soon', { dueDate: '2026-10-18' }), card('undated')],
      [at('late', 'ip'), at('soon', 'ip'), at('undated', 'ip')],
    )
    const rows = boardAttention(graph, 'b', [], flows(), { now: NOW }).rows
    const by = Object.fromEntries(rows.map((r) => [r.item.id, r.signals.map((s) => s.key)]))
    expect(by.late).toContain('overdue')
    expect(by.soon).not.toContain('overdue')
    expect(by.undated).not.toContain('overdue')
  })

  it('is one array: every count is the rows carrying that signal, and none exceeds Unfinished', () => {
    const graph = cardsBoard(
      [
        card('a', { dueDate: '2026-10-01' }),
        card('b', { assignees: ['u'], priority: 'low' }),
        card('c', { assignees: [], priority: 'medium' }),
        card('d', { assignees: ['u'], priority: 'urgent' }),
        card('e'),
      ],
      [at('a', 'ip', NOW - 20 * DAY), at('b', 'ip'), at('c', 'ns', NOW - 10 * DAY), at('d', 'backlog'), at('e', 'ip', NOW - 2 * DAY)],
    )
    const { rows, counts } = boardAttention(graph, 'b', [], flows(), { now: NOW })
    for (const tile of ATTENTION_TILES) {
      expect(counts[tile.key], tile.key).toBe(rows.filter((r) => r.signals.some((s) => s.key === tile.key)).length)
      expect(counts[tile.key], tile.key).toBeLessThanOrEqual(rows.length)
    }
  })

  it('orders by the number of signals, then the oldest known age, then the title', () => {
    const graph = cardsBoard(
      [
        card('A', { title: 'Alpha', dueDate: '2026-10-01' }),
        card('B', { title: 'Bravo', dueDate: '2026-10-01' }),
        card('C', { title: 'Charlie' }),
        card('D', { title: 'Delta', assignees: ['u'] }),
        card('E', { title: 'Echo', assignees: ['u'], priority: 'low', dueDate: '2026-12-01' }),
      ],
      [
        at('A', 'ip', NOW - 2 * DAY),
        at('B', 'ip', NOW - 10 * DAY),
        at('C', 'ip', NOW - DAY),
        at('D', 'ip'),
        at('E', 'ip', NOW - DAY),
      ],
    )
    // Alpha and Bravo are overdue, Charlie unassigned; Bravo is the oldest of those. Delta and
    // Echo carry nothing, and only Echo has a stamp to order by.
    const attention = boardAttention(graph, 'b', [], flows(), { now: NOW })
    expect(attention.rows.map((r) => r.item.id)).toEqual(['B', 'A', 'C', 'E', 'D'])
    expect(attention.rows.find((r) => r.item.id === 'C')?.signals).toHaveLength(1)
    expect(attention.rows.find((r) => r.item.id === 'D')?.ageDays).toBeUndefined()
    expect(attention.rows.find((r) => r.item.id === 'E')?.signals).toEqual([])
  })

  it('puts the highest priority first among the work that needs a look', () => {
    const graph = cardsBoard(
      [
        card('low', { title: 'Low', priority: 'low' }),
        card('none', { title: 'None' }),
        card('high', { title: 'High', priority: 'high' }),
        card('urgent', { title: 'Urgent', priority: 'urgent' }),
      ],
      [at('low', 'ip', NOW - DAY), at('none', 'ip', NOW - DAY), at('high', 'ip', NOW - DAY), at('urgent', 'ip', NOW)],
    )
    // All four are unassigned, so all four need a look. Priority leads; nobody's judgement goes last.
    expect(boardAttention(graph, 'b', [], flows(), { now: NOW }).rows.map((r) => r.item.id)).toEqual([
      'urgent',
      'high',
      'low',
      'none',
    ])
  })

  it('does not call Not Started work unassigned', () => {
    const graph = cardsBoard([card('a')], [at('a', 'ns', NOW - DAY)])
    const attention = boardAttention(graph, 'b', [], flows(), { now: NOW })
    expect(attention.counts.unassigned).toBe(0)
    expect(attention.rows.find((r) => r.item.id === 'a')?.signals).toEqual([])
  })

  it('does not count a card placed on another board', () => {
    const graph = cardsBoard([card('a')], [at('a', 'ip', NOW - DAY, 'other')])
    expect(boardAttention(graph, 'b', [], flows(), { now: NOW }).rows).toEqual([])
  })

  it('says nothing at all for a board with no work on it', () => {
    const attention = boardAttention(cardsBoard([], []), 'b', [], flows(), { now: NOW })
    expect(attention.rows).toEqual([])
    expect(attention.counts).toEqual({
      blocked: 0,
      waiting: 0,
      overdue: 0,
      dueSoon: 0,
      lateSubtask: 0,
      lateStart: 0,
      stale: 0,
      unassigned: 0,
    })
  })
})

describe('the status column', () => {
  it('names the lowest-level column, without its ancestors or the flow', () => {
    const support: BoardFlow = { id: 'f-support', boardId: 'b', kind: 'cards', name: 'Support', order: 1 }
    const supportQueue: Lane = {
      id: 'support-queue',
      boardId: 'b',
      parentId: 'root-b',
      order: 0,
      name: 'Support queue',
      stage: 'inProgress',
      flowId: 'f-support',
    }
    const dev: Lane = { id: 'dev', boardId: 'b', parentId: 'ip', order: 0, name: 'Dev', flowId: CARDS }
    const graph = cardsBoard(
      [card('a'), card('b')],
      [at('a', 'dev'), at('b', 'support-queue')],
      [dev, root('b', 'f-support'), supportQueue],
    )
    const attention = boardAttention(graph, 'b', [], [...flows(), support], { now: NOW })
    const status = (id: string) => attention.rows.find((r) => r.item.id === id)!.status
    expect(status('a')).toBe('Dev')
    expect(status('b')).toBe('Support queue')
  })
})

describe('board attention on a coordination board', () => {
  const initiativeType: IssueType = { id: 't-initiative', name: 'Initiative', color: '#6366f1' }
  const program: Board = {
    id: 'p',
    name: 'Programme',
    band: 'program',
    description: '',
    linkedWorkflows: [{ boardId: 't', flowId: 'f-t-initiatives' }],
  }
  const team: Board = { id: 't', name: 'Team', band: 'team', description: '' }

  it('reads linked initiatives through the health rules, not the program\'s own', () => {
    const items = [
      card('init', { typeId: 't-initiative', dueDate: '2026-10-01' }),
      card('init2', { typeId: 't-initiative', assignees: ['u-1'], dueDate: iso(NOW + 3 * DAY), targetStartDate: iso(NOW - 5 * DAY) }),
      card('own', { typeId: 't-initiative', dueDate: '2026-10-01' }),
      card('k1', { assignees: [], blocked: true }),
      card('k2', { assignees: [] }),
    ]
    const edges: Edge[] = [
      { id: 'e1', kind: 'decomposition', from: 'init', to: 'k1' },
      { id: 'e2', kind: 'decomposition', from: 'init', to: 'k2' },
    ]
    const graph: Graph = {
      items,
      edges,
      // k1 waits on k2: the initiative's work below has an open dependency.
      links: [{ id: 'l1', from: 'k2', to: 'k1' }],
      placements: [
        // The program's own initiative has a signal, but it is not linked work.
        at('own', 'own-init', NOW - 30 * DAY, 'p'),
        at('init', 'team-init-ip', NOW - 30 * DAY, 't'),
        at('init2', 'team-init-backlog', NOW - 2 * DAY, 't'),
        // The work below lives on a team board; only its stage and stamp are read here.
        at('k1', 'team-ip', NOW - 30 * DAY, 't'),
        at('k2', 'team-ip', NOW - 30 * DAY, 't'),
      ],
      lanes: [
        root('p', INIT),
        lane('own-init', 'inProgress', 'p', INIT),
        root('t'),
        lane('team-ip', 'inProgress', 't'),
        lane('team-init-ip', 'inProgress', 't', INIT),
        lane('team-init-backlog', 'backlog', 't', INIT),
      ],
    }

    const attention = linkedBoardAttention(graph, 'p', [initiativeType], { boards: [program, team], now: NOW })
    expect(attention.population).toBe('linked')
    expect(attention.rows).toHaveLength(2)
    const row = attention.rows[0]
    expect(row.item.id).toBe('init')
    // Its section is derived from the work below, so it reads in the same words as the column.
    expect(row.status).toBe('In Progress')
    expect(row.stage).toBe('inProgress')
    expect(row.boardId).toBe('t')
    expect(row.ageDays).toBe(30)
    expect(attention.rows.map((r) => r.item.id)).not.toContain('own')
    expect(row.signals.map((s) => s.key)).toEqual(['blocked', 'waiting', 'overdue', 'stale', 'unassigned'])
    expect(row.signals.find((s) => s.key === 'blocked')?.why).toContain('blocked')
    expect(row.signals.find((s) => s.key === 'waiting')?.why).toContain('waits')
    expect(row.signals.find((s) => s.key === 'unassigned')?.why).toContain('no owner')
    expect(row.signals.find((s) => s.key === 'overdue')?.why).toBe(
      "This initiative's due date (2026-10-01) has passed",
    )

    // The second initiative has not begun: its planned start passed and it is due inside the week.
    const soonToStart = attention.rows[1]
    expect(soonToStart.item.id).toBe('init2')
    expect(soonToStart.signals.map((s) => s.key)).toEqual(['dueSoon', 'lateStart'])

    expect(attention.counts).toEqual({
      blocked: 1,
      waiting: 1,
      overdue: 1,
      dueSoon: 1,
      lateSubtask: 0,
      lateStart: 1,
      stale: 1,
      unassigned: 1,
    })
  })

  it('keeps the board\'s own initiatives as its attention population', () => {
    const graph: Graph = {
      items: [
        card('own', { typeId: 't-initiative', dueDate: '2026-10-01' }),
        card('linked', { typeId: 't-initiative', dueDate: '2026-10-01' }),
      ],
      edges: [],
      links: [],
      placements: [at('own', 'own-init', NOW - 30 * DAY, 'p'), at('linked', 'team-init-ip', NOW - 30 * DAY, 't')],
      lanes: [
        root('p', INIT),
        lane('own-init', 'inProgress', 'p', INIT),
        root('t'),
        lane('team-init-ip', 'inProgress', 't', INIT),
      ],
    }
    const attention = boardAttention(graph, 'p', [initiativeType], flows('p'), { boards: [program, team], now: NOW })
    expect(attention.population).toBe('initiatives')
    expect(attention.rows.map((row) => row.item.id)).toEqual(['own'])
  })

  it('leaves finished initiatives out of the population', () => {
    const graph: Graph = {
      items: [card('done-init', { typeId: 't-initiative' })],
      edges: [],
      links: [],
      placements: [at('done-init', 'init-done', NOW - DAY, 'p')],
      lanes: [root('p', INIT), lane('init-done', 'done', 'p', 'initiatives')],
    }
    expect(boardAttention(graph, 'p', [initiativeType], flows('p'), { boards: [program], now: NOW }).rows).toEqual([])
  })
})

describe('ordering', () => {
  it('is stable and deterministic when two rows agree on every key', () => {
    const rows = [
      { item: card('b', { title: 'beta' }), status: '', signals: [] },
      { item: card('a', { title: 'Alpha' }), status: '', signals: [] },
      { item: card('c', { title: 'ALPHA' }), status: '', signals: [] },
    ]
    expect(orderRows(rows).map((r) => r.item.title)).toEqual(['Alpha', 'ALPHA', 'beta'])
  })
})
