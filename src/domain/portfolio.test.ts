import { describe, expect, it } from 'vitest'
import { initiativeWarningReading, objectiveInitiativeRows, objectiveInitiativeStatus, periodPortfolioSummary, portfolioHeatmap } from './portfolio'
import type { Graph } from './derive'
import type { Edge, Item, Lane, Objective, Period, Placement } from './types'

const now = new Date('2026-10-30T12:00:00').getTime()
const lanes: Lane[] = [
  { id: 'l-todo', boardId: 'b-portfolio', parentId: null, order: 0, name: 'Doing', flowId: 'f-init', stage: 'inProgress' },
  { id: 'l-done', boardId: 'b-portfolio', parentId: null, order: 1, name: 'Done', flowId: 'f-init', stage: 'done' },
]
const item = (id: string, extra: Partial<Item> = {}): Item => ({ id, title: id, typeId: 't-init', createdAt: 0, ...extra })
const place = (itemId: string, laneId: string): Placement => ({ id: `p-${itemId}`, boardId: 'b-portfolio', itemId, laneId })
const attribution = (objectiveId: string, initiativeId: string): Edge => ({
  id: `a-${objectiveId}-${initiativeId}`,
  kind: 'attribution',
  from: objectiveId,
  to: initiativeId,
})
const decomposition = (parent: string, child: string): Edge => ({
  id: `d-${parent}-${child}`,
  kind: 'decomposition',
  from: parent,
  to: child,
})
const objective = (id: string, periodId: string, title = id): Objective => ({ id, title, periodId })

const q4: Period = { id: 'p-q4', name: 'FY26 Q4', start: '2026-10-01', end: '2026-12-31' }
const q1: Period = { id: 'p-q1', name: 'FY27 Q1', start: '2027-01-01', end: '2027-03-31' }

/** One initiative with one leaf, so its rollup and health have something to read. */
function project(id: string, stage: 'l-todo' | 'l-done', extra: Partial<Item> = {}) {
  const initiative = item(id, extra)
  const leaf = item(`${id}-card`, {
    typeId: 't-story',
    assignees: ['u-1'],
    ...(extra.targetEndDate ? { targetEndDate: extra.targetEndDate } : {}),
  })
  return { initiative, leaf, edges: [decomposition(id, leaf.id)], placements: [place(leaf.id, stage)] }
}

function graphOf(initiatives: Item[], edges: Edge[], placements: Placement[]): Graph {
  const leaves = placements.map((placement) => item(placement.itemId, { typeId: 't-story', assignees: ['u-1'] }))
  return {
    items: [...initiatives, ...leaves],
    edges,
    links: [],
    placements,
    lanes,
  }
}

describe('the portfolio objective readings', () => {
  it('reads coverage, progress, health and its period from the work', () => {
    const risk = project('i-risk', 'l-todo', { targetEndDate: '2026-10-01' })
    // The leaf is blocked, so the initiative is at risk even though its own date means nothing here.
    risk.leaf.blocked = true
    const healthy = project('i-healthy', 'l-done', { targetEndDate: '2027-01-01' })
    const objectives = [objective('o-risk', 'p-q4'), objective('o-healthy', 'p-q4'), objective('o-gap', 'p-q4')]
    const graph = graphOf(
      [risk.initiative, healthy.initiative],
      [attribution('o-risk', 'i-risk'), decomposition('i-risk', 'i-risk-card'), attribution('o-healthy', 'i-healthy'), decomposition('i-healthy', 'i-healthy-card')],
      [...risk.placements, ...healthy.placements],
    )
    // `graphOf` builds the leaf from its placement; the blocked flag belongs to that copy.
    graph.items.find((entry) => entry.id === 'i-risk-card')!.blocked = true

    const map = portfolioHeatmap(objectives, [q4], graph, now)
    const row = (id: string) => map.rows.find((entry) => entry.objective.id === id)!

    expect(row('o-risk')).toMatchObject({
      coverageGap: false,
      risk: 'atRisk',
      rollup: { total: 1, done: 0, percent: 0 },
    })
    expect(row('o-risk').period).toEqual(q4)
    expect(row('o-risk').health.level).toBe('atRisk')
    expect(row('o-healthy')).toMatchObject({ risk: 'onTrack', rollup: { total: 1, done: 1, percent: 100 } })
    expect(row('o-gap')).toMatchObject({ coverageGap: true, risk: 'unserved' })
    expect(row('o-gap').rollup).toBeUndefined()
    expect(map.counts).toMatchObject({ objectives: 3, atRisk: 1, onTrack: 1, unserved: 1 })
  })

  it('has no date of its own: an objective is due when its period ends, so the row carries the period', () => {
    const work = project('i-a', 'l-todo')
    const objectives = [objective('o-a', 'p-q4', 'A'), objective('o-stale', 'p-gone', 'Gone')]
    const graph = graphOf(
      [work.initiative],
      [attribution('o-a', 'i-a'), decomposition('i-a', 'i-a-card')],
      work.placements,
    )
    const map = portfolioHeatmap(objectives, [q4], graph, now)
    // A row whose period is gone is still a row — the work it carries must not vanish with it.
    expect(map.rows.map((row) => [row.objective.title, row.period?.name])).toEqual([
      ['A', 'FY26 Q4'],
      ['Gone', undefined],
    ])
  })

  it('carries each objective’s key results in authored order, with none on other rows', () => {
    const keyResults = [
      { id: 'kr-1', objectiveId: 'o-1', title: 'Signup completion 85%' },
      { id: 'kr-2', objectiveId: 'o-1', title: 'Trial to paid 12%' },
      { id: 'kr-3', objectiveId: 'o-2', title: 'Cost per tenant −25%' },
    ]
    const graph = graphOf([], [], [])
    const map = portfolioHeatmap(
      [objective('o-1', 'p-q4', 'First'), objective('o-2', 'p-q4', 'Second')],
      [q4],
      graph,
      now,
      keyResults,
    )
    expect(map.rows.map((row) => [row.objective.id, row.keyResults.map((kr) => kr.title)])).toEqual([
      ['o-1', ['Signup completion 85%', 'Trial to paid 12%']],
      ['o-2', ['Cost per tenant −25%']],
    ])
    // Key results are statements beside the reading; they do not invent work or coverage.
    expect(map.rows[0]).toMatchObject({ coverageGap: true, risk: 'unserved' })
    expect(map.rows[0].rollup).toBeUndefined()
  })

  it('counts an initiative mapped from another board, wherever it is placed', () => {
    const work = project('i-team', 'l-done')
    // The initiative lives on a team board; nothing about it is placed on the portfolio.
    const graph = graphOf(
      [work.initiative],
      [attribution('o-1', 'i-team'), decomposition('i-team', 'i-team-card')],
      work.placements,
    )
    const map = portfolioHeatmap([objective('o-1', 'p-q4')], [q4], graph, now)
    expect(map.rows[0].serving.map((item) => item.id)).toEqual(['i-team'])
    expect(map.rows[0].rollup).toMatchObject({ total: 1, done: 1, percent: 100 })
  })

  it('lists the periods its objectives are committed for, in reading order', () => {
    const a = project('i-a', 'l-todo')
    const b = project('i-b', 'l-todo')
    const objectives = [objective('o-b', 'p-q1', 'B'), objective('o-a', 'p-q4', 'A')]
    const graph = graphOf(
      [a.initiative, b.initiative],
      [attribution('o-a', 'i-a'), decomposition('i-a', 'i-a-card'), attribution('o-b', 'i-b'), decomposition('i-b', 'i-b-card')],
      [...a.placements, ...b.placements],
    )
    const map = portfolioHeatmap(objectives, [q1, q4], graph, now)
    expect(map.periods.map((period) => period.name)).toEqual(['FY26 Q4', 'FY27 Q1'])
    expect(map.rows.map((row) => row.objective.title)).toEqual(['A', 'B'])
    expect(portfolioHeatmap([], [q4], graph, now)).toMatchObject({ rows: [], periods: [], counts: { objectives: 0 } })
  })

  it('reads objectives in the board order, not alphabetically', () => {
    const graph = graphOf([], [], [])
    const ordered = [
      { ...objective('o-b', 'p-q4', 'B'), order: 0 },
      { ...objective('o-a', 'p-q4', 'A'), order: 1 },
    ]
    expect(portfolioHeatmap(ordered, [q4], graph, now).rows.map((row) => row.objective.title)).toEqual(['B', 'A'])
  })

  it('counts a shared leaf once, and a flag once per initiative that raises it', () => {
    const one = project('i-one', 'l-todo')
    const two = project('i-two', 'l-todo')
    // Both initiatives sit over the same card, which nobody owns: the rollup counts it once and
    // the unowned rule is one flag with two initiatives behind it.
    one.leaf.assignees = []
    const graph: Graph = {
      items: [one.initiative, two.initiative, one.leaf],
      edges: [
        attribution('o-1', 'i-one'),
        attribution('o-1', 'i-two'),
        decomposition('i-one', one.leaf.id),
        decomposition('i-two', one.leaf.id),
      ],
      links: [],
      placements: [place(one.leaf.id, 'l-todo')],
      lanes,
    }
    const map = portfolioHeatmap([objective('o-1', 'p-q4')], [q4], graph, now)
    expect(map.rows[0].rollup?.total).toBe(1)
    const unowned = map.rows[0].health.flags.filter((flag) => flag.flag === 'unowned')
    expect(unowned).toEqual([expect.objectContaining({ initiatives: 2 })])
    // Each serving initiative appears as its own cause, so the objective card can name the work.
    expect(unowned[0].causes.map((cause) => [cause.initiativeId, cause.initiativeTitle, cause.label])).toEqual([
      ['i-one', 'i-one', '1 unowned'],
      ['i-two', 'i-two', '1 unowned'],
    ])
  })

  it('summarises one period from the same rows the rail and cards read', () => {
    const a = project('i-a', 'l-todo')
    const b = project('i-b', 'l-done')
    const objectives = [objective('o-a', 'p-q4', 'A'), objective('o-b', 'p-q4', 'B'), objective('o-c', 'p-q1', 'C')]
    const keyResults = [
      { id: 'kr-a1', objectiveId: 'o-a', title: 'First on A' },
      { id: 'kr-a2', objectiveId: 'o-a', title: 'Second on A' },
      { id: 'kr-b1', objectiveId: 'o-b', title: 'First on B' },
    ]
    const graph = graphOf(
      [a.initiative, b.initiative],
      [
        attribution('o-a', 'i-a'),
        decomposition('i-a', 'i-a-card'),
        attribution('o-b', 'i-b'),
        decomposition('i-b', 'i-b-card'),
      ],
      [...a.placements, ...b.placements],
    )
    graph.items.find((entry) => entry.id === 'i-a-card')!.blocked = true
    const map = portfolioHeatmap(objectives, [q4, q1], graph, now, keyResults)
    expect(periodPortfolioSummary(map.rows, 'p-q4')).toEqual({
      objectives: 2,
      unserved: 0,
      atRisk: 1,
      watch: 0,
      onTrack: 1,
      keyResults: 3,
      initiatives: 2,
    })
    // The next period has an objective nothing serves: it is a coverage gap, not a zero score.
    expect(periodPortfolioSummary(map.rows, 'p-q1')).toEqual({
      objectives: 1,
      unserved: 1,
      atRisk: 0,
      watch: 0,
      onTrack: 0,
      keyResults: 0,
      initiatives: 0,
    })
    expect(periodPortfolioSummary(map.rows, 'p-none')).toMatchObject({ objectives: 0, keyResults: 0, initiatives: 0 })
  })
})

describe('the mapped initiative rows', () => {
  const stages: Array<{ id: string; stage: 'backlog' | 'notStarted' | 'inProgress' | 'done' }> = [
    { id: 'l-backlog', stage: 'backlog' },
    { id: 'l-not-started', stage: 'notStarted' },
    { id: 'l-in-progress', stage: 'inProgress' },
    { id: 'l-finished', stage: 'done' },
  ]
  const rowLanes: Lane[] = stages.map((entry, order) => ({
    id: entry.id,
    boardId: 'b-teams',
    parentId: null,
    order,
    name: entry.stage,
    flowId: 'f-init',
    stage: entry.stage,
  }))
  const laneFor = (stage: string) => stages.find((entry) => entry.stage === stage)!.id

  const readingOf = (id: string, options: { assignees?: string[] } = {}) =>
    item(id, { assignees: options.assignees ?? ['u-1'] })

  it('reads one row per initiative in stage reading order, not status groups', () => {
    const done = readingOf('i-done')
    const gap = readingOf('i-gap', { assignees: [] })
    const healthy = readingOf('i-healthy')
    const scheduled = readingOf('i-scheduled')
    const risk = readingOf('i-risk')
    const graph: Graph = {
      items: [
        done,
        gap,
        healthy,
        scheduled,
        risk,
        ...['i-done', 'i-gap', 'i-healthy', 'i-scheduled', 'i-risk'].map((id) =>
          item(`${id}-card`, { typeId: 't-story', assignees: id === 'i-gap' ? [] : ['u-1'] }),
        ),
      ],
      edges: ['i-done', 'i-gap', 'i-healthy', 'i-scheduled', 'i-risk'].map((id) => decomposition(id, `${id}-card`)),
      links: [],
      placements: [
        place('i-done-card', laneFor('done')),
        place('i-gap-card', laneFor('backlog')),
        place('i-healthy-card', laneFor('inProgress')),
        place('i-scheduled-card', laneFor('notStarted')),
        place('i-risk-card', laneFor('inProgress')),
      ],
      lanes: rowLanes,
    }
    graph.items.find((entry) => entry.id === 'i-done-card')!.resolvedAt = now - 2 * 86_400_000
    graph.items.find((entry) => entry.id === 'i-risk-card')!.blocked = true

    const rows = objectiveInitiativeRows([done, gap, healthy, scheduled, risk], graph, now)
    expect(rows.map((row) => row.item.id)).toEqual(['i-healthy', 'i-risk', 'i-scheduled', 'i-gap', 'i-done'])
    expect(rows.map((row) => row.stage)).toEqual(['inProgress', 'inProgress', 'notStarted', 'backlog', 'done'])
    expect(rows.map((row) => objectiveInitiativeStatus(row))).toEqual([
      'On schedule',
      '1 warning',
      'Scheduled',
      'Unassigned',
      'Completed',
    ])
    expect(rows.map((row) => row.tone)).toEqual(['healthy', 'risk', 'muted', 'muted', 'done'])
    expect(rows[1]).toMatchObject({ warningCount: 1, health: { level: 'atRisk' } })
    expect(rows[4].completedAt).toBe(now - 2 * 86_400_000)
  })

  it('counts the specific warning issues plus general findings, and pluralises the count', () => {
    const one = readingOf('i-one')
    const two = readingOf('i-two', { assignees: [] })
    const graph: Graph = {
      items: [
        one,
        two,
        item('i-one-card', { typeId: 't-story', assignees: ['u-1'], blocked: true }),
        item('i-one-other', { typeId: 't-story', assignees: ['u-1'], blocked: true }),
        item('i-two-card', { typeId: 't-story', assignees: [], blocked: true }),
      ],
      edges: [
        decomposition('i-one', 'i-one-card'),
        decomposition('i-one', 'i-one-other'),
        decomposition('i-two', 'i-two-card'),
      ],
      links: [],
      placements: [
        place('i-one-card', laneFor('inProgress')),
        place('i-one-other', laneFor('inProgress')),
        place('i-two-card', laneFor('inProgress')),
      ],
      lanes: rowLanes,
    }
    const rows = objectiveInitiativeRows([one, two], graph, now)
    // Two specific blocked issues are two warnings; the two rules on one issue are one issue warning.
    expect(objectiveInitiativeStatus(rows[0])).toBe('2 warnings')
    expect(objectiveInitiativeStatus(rows[1])).toBe('1 warning')
  })
})

describe('an initiative’s warning issues', () => {
  const issue = (id: string, title: string): Item => item(id, { title, typeId: 't-story' })
  const items = new Map<string, Item>([
    ['c-blocked', issue('c-blocked', 'Retire the legacy coupon service')],
    ['c-unowned', issue('c-unowned', 'Cache the pricing catalogue')],
  ])
  const health = {
    level: 'atRisk' as const,
    flags: [
      {
        flag: 'blocked' as const,
        label: '1 blocked',
        why: '1 card below is explicitly blocked',
        tone: 'risk' as const,
        items: ['c-blocked'],
      },
      { flag: 'stale' as const, label: 'Stale 74d', why: 'Nothing below it has moved for 74 days', tone: 'watch' as const },
      { flag: 'ownOverdue' as const, label: 'Overdue', why: "This initiative's due date has passed", tone: 'risk' as const },
      {
        flag: 'unowned' as const,
        label: '1 unowned',
        why: '1 card in progress below has no owner',
        tone: 'watch' as const,
        items: ['c-blocked', 'c-unowned', 'c-missing'],
      },
    ],
  }

  it('names the specific issues and their warning labels', () => {
    const reading = initiativeWarningReading(health, items)
    expect(reading.issues.map((entry) => [entry.item.title, entry.warnings.map((warning) => warning.label)])).toEqual([
      ['Retire the legacy coupon service', ['Blocked', 'Unowned']],
      ['Cache the pricing catalogue', ['Unowned']],
    ])
  })

  it('keeps subtree findings that name no issue apart', () => {
    const reading = initiativeWarningReading(health, items)
    expect(reading.general).toEqual([
      { flag: 'stale', label: 'Stale 74d', why: 'Nothing below it has moved for 74 days', tone: 'watch' },
    ])
  })

  it('keeps warnings on the initiative itself apart from connected issues', () => {
    const reading = initiativeWarningReading(health, items)
    expect(reading.own).toEqual([
      { flag: 'ownOverdue', label: 'Overdue', why: "This initiative's due date has passed", tone: 'risk' },
    ])
    // The own warning is not repeated against any connected issue.
    expect(reading.issues.flatMap((entry) => entry.warnings.map((warning) => warning.flag))).not.toContain('ownOverdue')
  })
})
