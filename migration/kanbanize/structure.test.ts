import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { readDesign } from '../../server/workspace/structure.ts'
import { initiativeTypeId } from '../../src/domain/board.ts'
import { MAX_CRITERION_TEXT, MAX_EXIT_CRITERIA } from '../../src/domain/exitCriteria.ts'
import { cardsFlows, initiativesFlow } from '../../src/domain/flows.ts'
import { STAGES, childrenOf, leafLanes, rootLane, topLevelLanes } from '../../src/domain/lanes.ts'
import type { Lane } from '../../src/domain/types.ts'
import { readExport } from './read.ts'
import { newReport } from './report.ts'
import { convertStructure } from './structure.ts'
import type { KzCard, KzExport } from './types.ts'

const FIXTURE = fileURLToPath(new URL('./fixture/', import.meta.url))
const BOARD = 'kz-board-20'

const temp: string[] = []
afterEach(() => {
  for (const dir of temp.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function convert(exp: KzExport = readExport(FIXTURE)) {
  const report = newReport()
  return { structure: convertStructure(exp, [20], report), report, exp }
}

/** A writable copy of the fixture, to change the order lists in. */
function copyOfFixture(): string {
  const dir = mkdtempSync(join(tmpdir(), 'kz-structure-'))
  temp.push(dir)
  cpSync(FIXTURE, dir, { recursive: true })
  return dir
}

const laneById =(lanes: Lane[], id: string): Lane => {
  const lane = lanes.find((l) => l.id === id)
  if (!lane) throw new Error(`no lane ${id}`)
  return lane
}

const card = (exp: KzExport, id: number): KzCard => exp.cards.find((c) => c.id === id)!

describe('convertStructure', () => {
  it('makes one cards flow per lane and exactly one initiatives flow', () => {
    const { structure } = convert()
    expect(structure.boards).toEqual([
      expect.objectContaining({ id: BOARD, name: 'Community Fair', band: 'team', wipEnforcement: 'block' }),
    ])
    // Workflow 1 has two lanes, the retired workflow 2 holds a card, workflow 5 is the timeline.
    expect(cardsFlows(structure.flows, BOARD).map((f) => [f.id, f.name, f.order])).toEqual([
      ['kz-flow-1-11', 'Event preparation · Planning', 0],
      ['kz-flow-1-12', 'Event preparation · Delivery', 1],
      ['kz-flow-2-21', 'Spring market (retired) (deaktiviert)', 2],
      ['kz-flow-5-51', 'Season', 3],
    ])
    expect(structure.flows.filter((f) => f.kind === 'initiatives')).toHaveLength(1)
    expect(initiativesFlow(structure.flows, BOARD)!.id).toBe('kz-flow-4-41')
    expect(structure.isInitiativeFlow(4)).toBe(true)
    expect(structure.isInitiativeFlow(1)).toBe(false)
    expect(structure.isInitiativeFlow(5)).toBe(false)
  })

  it('gives every flow the four typed columns', () => {
    const { structure } = convert()
    const { lanes, flows } = structure
    expect(flows).toHaveLength(5)
    for (const flow of flows) {
      const roots = lanes.filter((l) => l.flowId === flow.id && l.parentId === null)
      expect(roots.map((r) => r.id), flow.id).toEqual([flow.id.replace('kz-flow-', 'kz-root-')])
      const typed = topLevelLanes(lanes, flow.id)
      expect(typed.map((l) => l.stage), flow.id).toEqual(STAGES)
      expect(typed.map((l) => l.id), flow.id).toEqual(STAGES.map((s) => `${flow.id.replace('kz-flow-', 'kz-stage-')}-${s}`))
    }
    // The tree is well formed: unique ids, parents in the same flow and board, orders 0..n-1, a
    // stage only on the typed columns, an orientation on every container.
    expect(new Set(lanes.map((l) => l.id)).size).toBe(lanes.length)
    for (const lane of lanes) {
      expect(lane.boardId).toBe(BOARD)
      if (lane.parentId !== null) {
        const parent = laneById(lanes, lane.parentId)
        expect(parent.flowId, lane.id).toBe(lane.flowId)
        expect(Boolean(lane.stage), lane.id).toBe(parent.parentId === null)
      }
      const kids = childrenOf(lanes, lane.id)
      expect(kids.map((k) => k.order), lane.id).toEqual(kids.map((_, i) => i))
      if (kids.length > 0) expect(lane.orientation, lane.id).toBe('columns')
      expect((lane.exitCriteria ?? []).length).toBeLessThanOrEqual(MAX_EXIT_CRITERIA)
      for (const c of lane.exitCriteria ?? []) expect(c.text.length).toBeLessThanOrEqual(MAX_CRITERION_TEXT)
    }
    // The initiatives flow drops the workflow's own steps.
    expect(lanes.filter((l) => l.flowId === 'kz-flow-4-41')).toHaveLength(5)
    expect(lanes.some((l) => l.id.startsWith('kz-col-400'))).toBe(false)
  })

  it('splits In Progress into the steps, and a nested column once more', () => {
    const { lanes } = convert().structure
    const inProgress = laneById(lanes, 'kz-stage-1-11-inProgress')
    expect(inProgress.orientation).toBe('columns')
    expect(childrenOf(lanes, inProgress.id).map((l) => [l.id, l.name])).toEqual([['kz-col-1003-11', 'Doing']])
    expect(laneById(lanes, 'kz-col-1003-11').orientation).toBe('columns')
    expect(childrenOf(lanes, 'kz-col-1003-11').map((l) => [l.id, l.name])).toEqual([
      ['kz-col-1004-11', 'Making'],
      ['kz-col-1005-11', 'Waiting for others'],
    ])
    // The second lane has its own copy of the steps.
    expect(childrenOf(lanes, 'kz-col-1003-12').map((l) => l.id)).toEqual(['kz-col-1004-12', 'kz-col-1005-12'])
    // A section with one column keeps the typed column as the cell, under the column's name.
    const backlog = laneById(lanes, 'kz-stage-1-11-backlog')
    expect(backlog.name).toBe('Ideas')
    expect(childrenOf(lanes, backlog.id)).toEqual([])
    expect(leafLanes(lanes, 'kz-flow-1-11').map((l) => l.id)).toEqual([
      'kz-stage-1-11-backlog',
      'kz-stage-1-11-notStarted',
      'kz-col-1004-11',
      'kz-col-1005-11',
      'kz-col-1006-11',
      'kz-col-1007-11',
    ])
  })

  it('puts Ready to Archive under Done', () => {
    const { lanes } = convert().structure
    for (const [flow, done, archive] of [
      ['1-11', 'kz-col-1006-11', 'kz-col-1007-11'],
      ['2-21', 'kz-col-2004-21', 'kz-col-2005-21'],
      ['5-51', 'kz-col-5004-51', 'kz-col-5005-51'],
    ]) {
      const stage = laneById(lanes, `kz-stage-${flow}-done`)
      expect(stage.orientation).toBe('columns')
      expect(childrenOf(lanes, stage.id).map((l) => l.id)).toEqual([done, archive])
    }
    expect(laneById(lanes, 'kz-col-1007-11').name).toBe('Ready to Archive')
  })

  it('carries limit, kind, description and exit criteria', () => {
    const { lanes } = convert().structure
    // Workflow 5 has one lane, so the column limit is the cell's own.
    expect(laneById(lanes, 'kz-stage-5-51-inProgress')).toMatchObject({
      wipLimit: 3,
      description: 'Only what runs this season',
      kind: 'activity',
    })
    expect(laneById(lanes, 'kz-col-1005-11').kind).toBe('queue')
    expect(laneById(lanes, 'kz-col-1004-11').kind).toBe('activity')
    expect(laneById(lanes, 'kz-col-1006-11').exitCriteria).toEqual([
      { id: 'kz-crit-1-11', text: 'Photos taken' },
      { id: 'kz-crit-2-11', text: 'Invoices sent' },
      { id: 'kz-crit-3-11', text: 'Hall swept' },
    ])
    expect(laneById(lanes, 'kz-col-1006-12').exitCriteria!.map((c) => c.id)).toEqual([
      'kz-crit-1-12',
      'kz-crit-2-12',
      'kz-crit-3-12',
    ])
    // A typed column that stands for a single column carries all five: name, kind, description, limit, criteria.
    const exp = readExport(FIXTURE)
    const s = exp.structures.get(20)!
    exp.structures.set(20, { ...s, columns: s.columns.map((c) => (c.id === 5003 ? { ...c, checklistItemIds: [1] } : c)) })
    expect(laneById(convert(exp).structure.lanes, 'kz-stage-5-51-inProgress')).toMatchObject({
      name: 'In Progress',
      stage: 'inProgress',
      kind: 'activity',
      description: 'Only what runs this season',
      wipLimit: 3,
      exitCriteria: [{ id: 'kz-crit-1-51', text: 'Photos taken' }],
    })
    // A column without a description, limit or criteria leaves the fields out.
    const ideas = laneById(lanes, 'kz-stage-1-11-backlog')
    expect('description' in ideas || 'wipLimit' in ideas || 'exitCriteria' in ideas).toBe(false)
  })

  it('does not copy a limit onto two lanes', () => {
    const { structure, report } = convert()
    for (const id of ['kz-stage-1-11-notStarted', 'kz-stage-1-12-notStarted']) {
      const cell = laneById(structure.lanes, id)
      expect(cell.name).toBe('Ready')
      expect(cell.wipLimit).toBeUndefined()
      expect(cell.description).toBe('Limit in Kanbanize: 3 über alle Lanes')
    }
    expect(report.counts.limit_ueber_lanes).toBe(1)
    // The cell limit of 1002 in lane 11 is counted, not carried.
    expect(report.counts.nicht_uebernommen_zellenlimits).toBe(1)
  })

  it('converts a disabled workflow only when cards sit in it', () => {
    const { structure } = convert()
    expect(structure.flows.find((f) => f.id === 'kz-flow-2-21')?.name).toBe('Spring market (retired) (deaktiviert)')
    expect(structure.flows.some((f) => f.id === 'kz-flow-3-31')).toBe(false)
    expect(structure.flows.some((f) => f.id === 'kz-flow-3-32')).toBe(false)
    expect(structure.lanes.some((l) => /-3-3[12]-|-3[12]$/.test(l.id))).toBe(false)
  })

  it('finds a cell for a card whose lane or column is gone', () => {
    const { structure, exp } = convert()
    // Lane 99 is gone: the first flow of workflow 1, in the card's own column.
    expect(structure.cellFor(card(exp, 202))).toEqual({ laneId: 'kz-stage-1-11-backlog', boardId: BOARD, substituted: 'lane' })
    // Column 999 is gone: an archived card goes to Done, its first cell.
    expect(structure.cellFor(card(exp, 203))).toEqual({ laneId: 'kz-col-1006-11', boardId: BOARD, substituted: 'column' })
    // A discarded or live card with a lost column goes to Backlog.
    expect(structure.cellFor({ ...card(exp, 301), columnId: 999 })).toEqual({
      laneId: 'kz-stage-1-12-backlog',
      boardId: BOARD,
      substituted: 'column',
    })
    // The ordinary cases, for contrast.
    expect(structure.cellFor(card(exp, 102))).toEqual({ laneId: 'kz-col-1004-11', boardId: BOARD })
    expect(structure.cellFor(card(exp, 108))).toEqual({ laneId: 'kz-col-1006-12', boardId: BOARD })
    expect(structure.cellFor(card(exp, 201))).toEqual({ laneId: 'kz-stage-2-21-inProgress', boardId: BOARD })
    expect(structure.cellFor(card(exp, 111))).toEqual({ laneId: 'kz-stage-5-51-inProgress', boardId: BOARD })
    // An initiative lands in the typed column of its section.
    expect(structure.cellFor(card(exp, 109))).toEqual({ laneId: 'kz-stage-4-41-inProgress', boardId: BOARD })
    expect(structure.cellFor(card(exp, 110))).toEqual({ laneId: 'kz-stage-4-41-notStarted', boardId: BOARD })
    // A card of a board that was not converted has no cell.
    expect(structure.cellFor({ ...card(exp, 102), boardId: 19 })).toBeUndefined()
  })

  it('finds a cell for every card of a converted board', () => {
    const { structure, exp } = convert()
    // Lane and column both gone: 'column' wins.
    expect(structure.cellFor({ ...card(exp, 202), columnId: 999 })).toEqual({ laneId: 'kz-col-1006-11', boardId: BOARD, substituted: 'column' })
    // A workflow the structure does not know: the board's first cards flow, Done or Backlog.
    expect(structure.cellFor({ ...card(exp, 203), workflowId: 999 })).toEqual({ laneId: 'kz-col-1006-11', boardId: BOARD, substituted: 'column' })
    expect(structure.cellFor({ ...card(exp, 301), workflowId: 999 })).toEqual({ laneId: 'kz-stage-1-11-backlog', boardId: BOARD, substituted: 'column' })
    expect(structure.cellFor({ ...card(exp, 102), workflowId: 999 })).toEqual({ laneId: 'kz-stage-1-11-backlog', boardId: BOARD, substituted: 'column' })
    // An initiative whose column or lane is gone.
    expect(structure.cellFor({ ...card(exp, 109), columnId: 999 })).toEqual({ laneId: 'kz-stage-4-41-backlog', boardId: BOARD, substituted: 'column' })
    expect(structure.cellFor({ ...card(exp, 109), laneId: 99 })).toEqual({ laneId: 'kz-stage-4-41-inProgress', boardId: BOARD, substituted: 'lane' })
  })

  it('finds a cell for a card of a workflow skipped for having no lane', () => {
    const exp = readExport(FIXTURE)
    const s = exp.structures.get(20)!
    exp.structures.set(20, {
      ...s,
      workflows: s.workflows.map((w) => (w.id === 2 ? { ...w, topLaneIds: [], bottomLaneIds: [] } : w)),
      lanes: s.lanes.filter((l) => l.workflowId !== 2),
    })
    const { structure, report } = convert(exp)
    expect(report.warnings).toContainEqual({ code: 'workflow_ohne_lane', ref: '2' })
    expect(structure.flows.some((f) => f.id.startsWith('kz-flow-2-'))).toBe(false)
    // Card 201 is archived in workflow 2.
    expect(structure.cellFor(card(exp, 201))).toEqual({ laneId: 'kz-col-1006-11', boardId: BOARD, substituted: 'column' })
  })

  it('gives a board without a cards workflow an empty cards flow', () => {
    const exp = readExport(FIXTURE)
    const s = exp.structures.get(20)!
    exp.structures.set(20, { ...s, workflows: s.workflows.filter((w) => w.type === 1) })
    const { structure, report } = convert(exp)
    expect(structure.flows.map((f) => [f.id, f.kind, f.name, f.order])).toEqual([
      ['kz-flow-cards-20', 'cards', 'Cards', 0],
      ['kz-flow-4-41', 'initiatives', 'Initiatives', 0],
    ])
    expect(topLevelLanes(structure.lanes, 'kz-flow-cards-20').map((l) => l.id)).toEqual(STAGES.map((st) => `kz-stage-cards-20-${st}`))
    expect(rootLane(structure.lanes, 'kz-flow-cards-20')!.id).toBe('kz-root-cards-20')
    expect(report.counts.board_ohne_kartenablauf).toBe(1)
    expect(report.warnings).toContainEqual({ code: 'board_ohne_kartenablauf', ref: '20' })
    const { boards, flows, lanes } = structure
    expect(readDesign(JSON.parse(JSON.stringify({ boards, flows, lanes, placements: [] })))?.lanes).toHaveLength(lanes.length)
    // A card of a workflow that is gone lands in it: Done when archived, Backlog otherwise.
    expect(structure.cellFor(card(exp, 102))).toEqual({ laneId: 'kz-stage-cards-20-backlog', boardId: BOARD, substituted: 'column' })
    expect(structure.cellFor(card(exp, 203))).toEqual({ laneId: 'kz-stage-cards-20-done', boardId: BOARD, substituted: 'column' })
    // The fixture as it is needs no such flow.
    expect(convert().report.counts.board_ohne_kartenablauf).toBeUndefined()
  })

  it('produces a design the server accepts', () => {
    const { boards, flows, lanes } = convert().structure
    const design = readDesign(JSON.parse(JSON.stringify({ boards, flows, lanes, placements: [] })))
    expect(design).not.toBeNull()
    expect(design!.lanes).toHaveLength(lanes.length)
    expect(design!.flows).toHaveLength(flows.length)
    for (const flow of flows) expect(rootLane(design!.lanes, flow.id)).toBeDefined()
  })

  it('turns types, tags, stickers and people into the workspace vocabulary', () => {
    const { structure, exp } = convert()
    expect(structure.issueTypes).toEqual([
      { id: 'kz-type-1', name: 'Task', color: '#3498db' },
      { id: 'kz-type-2', name: 'Idea', color: '#f1c40f' },
      expect.objectContaining({ id: 'kz-type-initiative', name: 'Initiative' }),
    ])
    expect(initiativeTypeId(structure.issueTypes)).toBe('kz-type-initiative')
    const stickerIds = [...new Set(exp.cards.flatMap((c) => c.stickers.map((s) => s.stickerId)))].sort((a, b) => a - b)
    expect(stickerIds.length).toBeGreaterThan(0)
    expect(structure.boards[0]!.tags).toEqual([
      { id: 'kz-tag-20-1', name: 'urgent-ish', color: '#e74c3c' },
      { id: 'kz-tag-20-2', name: 'print', color: '#9b59b6' },
      { id: 'kz-tag-20-3', name: 'programme', color: '#1abc9c' },
      ...stickerIds.map((id) => ({ id: `kz-sticker-20-${id}`, name: `Sticker ${id}`, color: '#64748b' })),
    ])
    expect(structure.users).toEqual([
      { id: 'kz-user-1', name: 'Ada Example' },
      { id: 'kz-user-2', name: 'Bruno Sample' },
      { id: 'kz-user-3', name: 'Carla Specimen' },
    ])
  })

  it('lets a board that allows exceeding only visualize its limits', () => {
    const dir = copyOfFixture()
    const path = join(dir, 'rohdaten', 'boards', 'structure_20.json')
    const raw = JSON.parse(readFileSync(path, 'utf8'))
    raw.data.allow_exceeding = 1
    writeFileSync(path, JSON.stringify(raw))
    expect(convert(readExport(dir)).structure.boards[0]!.wipEnforcement).toBe('visualize')
  })

  it('counts the limits and merged areas it does not carry', () => {
    const exp = readExport(FIXTURE)
    const s = exp.structures.get(20)!
    exp.structures.set(20, {
      ...s,
      laneSectionLimitCount: 2,
      mergedAreas: [{ id: 7, primaryColumnId: 1002, limit: 4, laneIds: [11, 12], columnIds: [1002] }],
    })
    const { report } = convert(exp)
    expect(report.counts).toMatchObject({
      nicht_uebernommen_zellenlimits: 1,
      nicht_uebernommen_lane_abschnittslimits: 2,
      nicht_uebernommen_zusammengelegte_bereiche: 1,
    })
    // The report carries ids and numbers only, never a name from the export.
    expect(JSON.stringify(report)).not.toMatch(/Community|Planning|Ready|Photos/)
  })

  it('chooses the initiatives workflow by its cards with children, then by position', () => {
    const exp = readExport(FIXTURE)
    const s = exp.structures.get(20)!
    const goals = s.workflows.find((w) => w.id === 4)!
    const second = { ...goals, id: 6, position: -1, name: 'Other goals', topLaneIds: [61], bottomLaneIds: [61], topColumnIds: [], bottomColumnIds: [] }
    const lane61 = { ...s.lanes.find((l) => l.id === 41)!, id: 61, workflowId: 6 }
    const column6003 = { ...s.columns.find((c) => c.id === 4003)!, id: 6003, workflowId: 6 }
    exp.structures.set(20, { ...s, workflows: [...s.workflows, second], lanes: [...s.lanes, lane61], columns: [...s.columns, column6003] })
    // Workflow 4 holds a card with children, workflow 6 none: 4 wins, 6 is a cards flow.
    const first = convert(exp).structure
    expect(first.isInitiativeFlow(4)).toBe(true)
    expect(first.flows.find((f) => f.id === 'kz-flow-6-61')?.kind).toBe('cards')
    // A card of that further type 1 workflow sits in its cards flow like any other card.
    expect(first.isInitiativeFlow(6)).toBe(false)
    expect(first.cellFor({ ...card(exp, 109), workflowId: 6, laneId: 61, columnId: 6003 })).toEqual({
      laneId: 'kz-stage-6-61-inProgress',
      boardId: BOARD,
    })
    // With no card with children anywhere, the smaller position wins.
    for (const c of exp.cards) c.linkedCards = c.linkedCards.filter((l) => l.type !== 'child')
    const tie = convert(exp).structure
    expect(tie.isInitiativeFlow(6)).toBe(true)
    expect(tie.isInitiativeFlow(4)).toBe(false)
    expect(initiativesFlow(tie.flows, BOARD)!.id).toBe('kz-flow-6-61')
  })

  it('prefers an enabled initiatives workflow to a disabled one with more parents', () => {
    const exp = readExport(FIXTURE)
    const s = exp.structures.get(20)!
    const goals = s.workflows.find((w) => w.id === 4)!
    // Workflow 4 is disabled but keeps its cards (109 has children); workflow 6 is enabled with none.
    const second = { ...goals, id: 6, position: 9, name: 'Other goals', topLaneIds: [61], bottomLaneIds: [61], topColumnIds: [], bottomColumnIds: [] }
    const lane61 = { ...s.lanes.find((l) => l.id === 41)!, id: 61, workflowId: 6 }
    exp.structures.set(20, {
      ...s,
      workflows: [...s.workflows.map((w) => (w.id === 4 ? { ...w, isEnabled: false } : w)), second],
      lanes: [...s.lanes, lane61],
    })
    const { structure } = convert(exp)
    expect(structure.isInitiativeFlow(6)).toBe(true)
    expect(structure.isInitiativeFlow(4)).toBe(false)
    expect(structure.flows.find((f) => f.id === 'kz-flow-4-41')).toMatchObject({ kind: 'cards', name: 'Goals (deaktiviert)' })
    // With only the disabled one, it is still the initiatives flow.
    exp.structures.set(20, { ...s, workflows: s.workflows.map((w) => (w.id === 4 ? { ...w, isEnabled: false } : w)) })
    expect(convert(exp).structure.isInitiativeFlow(4)).toBe(true)
  })

  it('gives a board without an initiatives workflow an empty initiatives flow', () => {
    const exp = readExport(FIXTURE)
    const structure20 = exp.structures.get(20)!
    exp.structures.set(20, { ...structure20, workflows: structure20.workflows.filter((w) => w.type !== 1) })
    const { structure } = convert(exp)
    const flow = initiativesFlow(structure.flows, BOARD)!
    expect(flow.id).toBe('kz-flow-init-20')
    expect(topLevelLanes(structure.lanes, flow.id).map((l) => l.id)).toEqual(STAGES.map((s) => `kz-stage-init-20-${s}`))
    expect(structure.isInitiativeFlow(4)).toBe(false)
  })

  it('follows the display order of lanes and columns, not their ids', () => {
    // Workflow 3 lists lane 32 before 31 and column 3006 before 3003; it has no cards, so enable it.
    const exp = readExport(FIXTURE)
    const s = exp.structures.get(20)!
    exp.structures.set(20, { ...s, workflows: s.workflows.map((w) => (w.id === 3 ? { ...w, isEnabled: true } : w)) })
    const { flows, lanes } = convert(exp).structure
    expect(cardsFlows(flows, BOARD).map((f) => [f.id, f.order])).toEqual([
      ['kz-flow-1-11', 0],
      ['kz-flow-1-12', 1],
      ['kz-flow-2-21', 2],
      ['kz-flow-3-32', 3],
      ['kz-flow-3-31', 4],
      ['kz-flow-5-51', 5],
    ])
    for (const lane of [32, 31]) {
      expect(childrenOf(lanes, `kz-stage-3-${lane}-inProgress`).map((l) => [l.id, l.order])).toEqual([
        [`kz-col-3006-${lane}`, 0],
        [`kz-col-3003-${lane}`, 1],
      ])
    }
  })

  it('follows a changed order in the export', () => {
    const path = join(copyOfFixture(), 'rohdaten', 'boards', 'structure_20.json')
    const raw = JSON.parse(readFileSync(path, 'utf8'))
    raw.data.workflow_order = [5, 4, 3, 2, 1]
    const wf1 = raw.data.workflows['1']
    wf1.top_lanes = [12, 11]
    wf1.section_columns['3'] = [1003, 1005, 1004]
    raw.data.child_columns['1003'] = [1005, 1004]
    writeFileSync(path, JSON.stringify(raw))
    const { structure, exp } = convert(readExport(join(path, '..', '..', '..')))
    expect(cardsFlows(structure.flows, BOARD).map((f) => [f.id, f.order])).toEqual([
      ['kz-flow-5-51', 0],
      ['kz-flow-2-21', 1],
      ['kz-flow-1-12', 2],
      ['kz-flow-1-11', 3],
    ])
    expect(structure.flows.map((f) => f.id)).toEqual(['kz-flow-5-51', 'kz-flow-2-21', 'kz-flow-1-12', 'kz-flow-1-11', 'kz-flow-4-41'])
    expect(childrenOf(structure.lanes, 'kz-col-1003-11').map((l) => [l.id, l.order])).toEqual([
      ['kz-col-1005-11', 0],
      ['kz-col-1004-11', 1],
    ])
    expect(leafLanes(structure.lanes, 'kz-flow-1-12').map((l) => l.id).slice(2, 4)).toEqual(['kz-col-1005-12', 'kz-col-1004-12'])
    // A card whose lane is gone now goes to the first lane in display order.
    expect(structure.cellFor(card(exp, 202))).toEqual({ laneId: 'kz-stage-1-12-backlog', boardId: BOARD, substituted: 'lane' })
  })

  it('keeps a lane or column that no order list names, after the named ones', () => {
    const path = join(copyOfFixture(), 'rohdaten', 'boards', 'structure_20.json')
    const raw = JSON.parse(readFileSync(path, 'utf8'))
    const wf1 = raw.data.workflows['1']
    wf1.top_lanes = [12]
    wf1.section_columns['3'] = [1003, 1005]
    raw.data.child_columns['1003'] = [1005]
    writeFileSync(path, JSON.stringify(raw))
    const { structure } = convert(readExport(join(path, '..', '..', '..')))
    expect(cardsFlows(structure.flows, BOARD).map((f) => f.id).slice(0, 2)).toEqual(['kz-flow-1-12', 'kz-flow-1-11'])
    for (const lane of [11, 12]) {
      expect(childrenOf(structure.lanes, `kz-col-1003-${lane}`).map((l) => l.id)).toEqual([`kz-col-1005-${lane}`, `kz-col-1004-${lane}`])
    }
  })

  it('is the same structure on every run', () => {
    const a = convert().structure
    const b = convert().structure
    expect(JSON.stringify([a.boards, a.flows, a.lanes, a.issueTypes, a.users])).toBe(
      JSON.stringify([b.boards, b.flows, b.lanes, b.issueTypes, b.users]),
    )
  })
})
