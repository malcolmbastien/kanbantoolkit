import { describe, expect, it } from 'vitest'
import { moveTargets, stripColumns, stripRole } from './columnStrip'
import type { Lane, Stage } from './types'

const FLOW = 'f-cards'

const root: Lane = { id: 'root', boardId: 'b', parentId: null, order: 0, name: '', flowId: FLOW, orientation: 'columns' }

const column = (id: string, order: number, name: string, extra: Partial<Lane> = {}): Lane => ({
  id,
  boardId: 'b',
  parentId: 'root',
  order,
  name,
  flowId: FLOW,
  ...extra,
})

const sub = (id: string, parentId: string, order: number, name: string, extra: Partial<Lane> = {}): Lane => ({
  id,
  boardId: 'b',
  parentId,
  order,
  name,
  flowId: FLOW,
  ...extra,
})

const four = (stage: (s: Stage) => Partial<Lane> = () => ({})): Lane[] => [
  root,
  // Listed out of order on purpose: the strip follows the board's order, not the array's.
  column('done', 3, 'Done', { stage: 'done', ...stage('done') }),
  column('backlog', 0, 'Backlog', { stage: 'backlog', ...stage('backlog') }),
  column('ready', 1, 'Not Started', { stage: 'notStarted', ...stage('notStarted') }),
  column('doing', 2, 'In Progress', { stage: 'inProgress', ...stage('inProgress') }),
]

const counts = (map: Record<string, number>) => (laneId: string) => map[laneId] ?? 0

describe('the column strip', () => {
  it('lists four plain columns in the board’s order', () => {
    const strip = stripColumns(four(), FLOW, { countOf: counts({ backlog: 3, ready: 2, doing: 1, done: 0 }) })
    expect(strip.map((c) => [c.id, c.name, c.count])).toEqual([
      ['backlog', 'Backlog', 3],
      ['ready', 'Not Started', 2],
      ['doing', 'In Progress', 1],
      ['done', 'Done', 0],
    ])
  })

  it('lists the two halves of a split column, and not the column itself', () => {
    const lanes = [
      ...four((stage) => (stage === 'inProgress' ? { orientation: 'columns' } : {})),
      sub('dev', 'doing', 0, 'Dev'),
      sub('test', 'doing', 1, 'Test'),
    ]
    const strip = stripColumns(lanes, FLOW, { countOf: counts({ dev: 2, test: 1, doing: 3 }) })
    expect(strip.map((c) => c.name)).toEqual(['Backlog', 'Not Started', 'In Progress › Dev', 'In Progress › Test', 'Done'])
    expect(strip.find((c) => c.id === 'doing')).toBeUndefined()
    expect(strip.find((c) => c.id === 'dev')?.count).toBe(2)
  })

  it('names a column split twice by its whole path', () => {
    const lanes = [
      ...four((stage) => (stage === 'inProgress' ? { orientation: 'columns' } : {})),
      sub('dev', 'doing', 0, 'Dev', { orientation: 'columns' }),
      sub('build', 'dev', 0, 'Build'),
      sub('review', 'dev', 1, 'Review'),
      sub('test', 'doing', 1, 'Test'),
    ]
    expect(stripColumns(lanes, FLOW, { countOf: () => 0 }).map((c) => c.name)).toEqual([
      'Backlog',
      'Not Started',
      'In Progress › Dev › Build',
      'In Progress › Dev › Review',
      'In Progress › Test',
      'Done',
    ])
  })

  it('keeps a column split into rows as one column: its rows are not columns', () => {
    const lanes = [
      ...four((stage) => (stage === 'inProgress' ? { orientation: 'rows' } : {})),
      sub('expedite', 'doing', 0, 'Expedite'),
      sub('standard', 'doing', 1, 'Standard'),
    ]
    expect(stripColumns(lanes, FLOW, { countOf: () => 0 }).map((c) => c.id)).toEqual(['backlog', 'ready', 'doing', 'done'])
  })

  it('lists a collapsed column, so it can still be reached, and not what is folded inside it', () => {
    const lanes = [
      ...four((stage) => (stage === 'inProgress' ? { orientation: 'columns' } : {})),
      sub('dev', 'doing', 0, 'Dev'),
      sub('test', 'doing', 1, 'Test'),
    ]
    const strip = stripColumns(lanes, FLOW, { countOf: () => 0, collapsed: { doing: true, ready: true } })
    expect(strip.map((c) => c.id)).toEqual(['backlog', 'ready', 'doing', 'done'])
  })

  it('reads a limit as ok, at or over', () => {
    const lanes = four((stage) =>
      stage === 'notStarted' ? { wipLimit: 1 } : stage === 'inProgress' ? { wipLimit: 2 } : stage === 'done' ? { wipLimit: 5 } : {},
    )
    const strip = stripColumns(lanes, FLOW, { countOf: counts({ backlog: 9, ready: 2, doing: 2, done: 1 }) })
    expect(strip.map((c) => [c.id, c.limit, c.state])).toEqual([
      ['backlog', null, 'ok'],
      ['ready', 1, 'over'],
      ['doing', 2, 'at'],
      ['done', 5, 'ok'],
    ])
  })

  it('takes a limit from the reader when the flow decides it elsewhere', () => {
    const strip = stripColumns(four((stage) => (stage === 'done' ? { wipLimit: 1 } : {})), FLOW, {
      countOf: () => 3,
      limitOf: () => undefined,
    })
    expect(strip.every((c) => c.limit === null && c.state === 'ok')).toBe(true)
  })

  it('lists every cell of a split section when the flow draws its cells in one row', () => {
    const lanes = [
      ...four((stage) => (stage === 'inProgress' ? { orientation: 'columns' } : {})),
      sub('dev', 'doing', 0, 'Dev', { orientation: 'rows' }),
      sub('a', 'dev', 0, 'A'),
      sub('b', 'dev', 1, 'B'),
      sub('test', 'doing', 1, 'Test'),
    ]
    expect(stripColumns(lanes, FLOW, { countOf: () => 0, cells: 'leaves' }).map((c) => c.name)).toEqual([
      'Backlog',
      'Not Started',
      'In Progress › A',
      'In Progress › B',
      'In Progress › Test',
      'Done',
    ])
  })

  it('is empty for a flow with no lanes', () => {
    expect(stripColumns([], FLOW, { countOf: () => 0 })).toEqual([])
  })
})

// A rows-split whose second row is split into columns: In Progress runs Expedite above Standard,
// and Standard is Dev beside Test. The page is In Progress; Dev and Test are inside it.
const rowsOverColumns = (): Lane[] => [
  ...four((stage) => (stage === 'inProgress' ? { orientation: 'rows' } : {})),
  sub('expedite', 'doing', 0, 'Expedite'),
  sub('standard', 'doing', 1, 'Standard', { orientation: 'columns' }),
  sub('dev', 'standard', 0, 'Dev'),
  sub('test', 'standard', 1, 'Test'),
]

describe('what a lane is to the strip', () => {
  it('stops at a rows-split, even when one of its rows is split into columns', () => {
    expect(stripColumns(rowsOverColumns(), FLOW, { countOf: () => 0 }).map((c) => c.id)).toEqual([
      'backlog',
      'ready',
      'doing',
      'done',
    ])
    expect(stripRole(rowsOverColumns(), 'doing')).toBe('column')
    expect(stripRole(rowsOverColumns(), 'standard')).toBe('inside')
    expect(stripRole(rowsOverColumns(), 'dev')).toBe('inside')
    expect(stripRole(rowsOverColumns(), 'test')).toBe('inside')
    expect(stripRole(rowsOverColumns(), 'root')).toBe('path')
  })

  it('calls a split into columns a path, and what a folded column holds inside it', () => {
    const lanes = [
      ...four((stage) => (stage === 'inProgress' ? { orientation: 'columns' } : {})),
      sub('dev', 'doing', 0, 'Dev'),
      sub('test', 'doing', 1, 'Test'),
    ]
    expect(stripRole(lanes, 'doing')).toBe('path')
    expect(stripRole(lanes, 'dev')).toBe('column')
    expect(stripRole(lanes, 'doing', { doing: true })).toBe('column')
    expect(stripRole(lanes, 'dev', { doing: true })).toBe('inside')
  })

  it('is one rule with the strip: a lane is a column exactly when the strip lists it', () => {
    const shapes: { lanes: Lane[]; collapsed?: Record<string, boolean> }[] = [
      { lanes: four() },
      { lanes: rowsOverColumns() },
      { lanes: rowsOverColumns(), collapsed: { doing: true } },
      {
        lanes: [
          ...four((stage) => (stage === 'inProgress' ? { orientation: 'columns' } : {})),
          sub('dev', 'doing', 0, 'Dev', { orientation: 'columns' }),
          sub('build', 'dev', 0, 'Build'),
          sub('review', 'dev', 1, 'Review', { orientation: 'rows' }),
          sub('r1', 'review', 0, 'R1', { orientation: 'columns' }),
          sub('r1a', 'r1', 0, 'R1a'),
          sub('r1b', 'r1', 1, 'R1b'),
          sub('test', 'doing', 1, 'Test'),
        ],
      },
      {
        lanes: [
          ...four((stage) => (stage === 'inProgress' ? { orientation: 'columns' } : {})),
          sub('dev', 'doing', 0, 'Dev'),
          sub('test', 'doing', 1, 'Test'),
        ],
        collapsed: { dev: true },
      },
    ]
    for (const { lanes, collapsed } of shapes) {
      const listed = stripColumns(lanes, FLOW, { countOf: () => 0, collapsed }).map((c) => c.id)
      const columns = lanes.filter((l) => stripRole(lanes, l.id, collapsed) === 'column').map((l) => l.id)
      expect(new Set(columns)).toEqual(new Set(listed))
    }
  })
})

describe('the columns a card can be moved to', () => {
  it('are the flow’s cells, named the way the strip names them', () => {
    const lanes = [...four(), sub('dev', 'doing', 0, 'Dev'), sub('test', 'doing', 1, 'Test')]
    expect(moveTargets(lanes, FLOW)).toEqual([
      { id: 'backlog', name: 'Backlog' },
      { id: 'ready', name: 'Not Started' },
      { id: 'dev', name: 'In Progress › Dev' },
      { id: 'test', name: 'In Progress › Test' },
      { id: 'done', name: 'Done' },
    ])
  })

  it('reach into a column split into rows, which the strip shows as one page', () => {
    // A card lands in a cell, never in the column that holds cells: the strip pages through the
    // column, the move names each cell in it.
    const lanes = [
      ...four((stage) => (stage === 'inProgress' ? { orientation: 'rows' } : {})),
      sub('urgent', 'doing', 0, 'Urgent'),
      sub('normal', 'doing', 1, 'Normal'),
    ]
    expect(stripColumns(lanes, FLOW, { countOf: () => 0 }).map((c) => c.id)).toContain('doing')
    expect(moveTargets(lanes, FLOW).map((c) => c.name)).toEqual([
      'Backlog',
      'Not Started',
      'In Progress › Urgent',
      'In Progress › Normal',
      'Done',
    ])
  })
})
