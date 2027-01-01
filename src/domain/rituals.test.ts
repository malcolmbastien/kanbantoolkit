import { describe, expect, it } from 'vitest'
import { createSeed, SEED_TODAY } from './seed'
import { okrSummaryReading, queueBottlenecksReading, wipStandupReading } from './rituals'

const seed = createSeed()

describe('Lean ritual readings', () => {
  it('prepares an ageing WIP standup from the team cards flows and their limits', () => {
    const reading = wipStandupReading(seed, { now: SEED_TODAY })
    expect(reading.scope.boardId).toBeNull()
    expect(reading.boards.map((board) => board.boardId)).toEqual(expect.arrayContaining(['b-atlas', 'b-nova']))
    expect(reading.boards.every((board) => !board.boardId.startsWith('b-strategy'))).toBe(true)

    const atlas = reading.boards.find((board) => board.boardId === 'b-atlas')!
    const cards = atlas.flows.find((flow) => flow.flowName === 'Cards')!
    const progress = cards.columns.map((column) => column.laneName)
    expect(progress).toEqual(['Dev', 'Test'])
    const dev = cards.columns.find((column) => column.laneName === 'Dev')!
    expect(dev.count).toBeGreaterThan(0)
    const ages = dev.cards.map((card) => card.ageDays)
    expect(ages).toEqual([...ages].sort((left, right) => right - left))

    // The demo's over-limit Committed queue is named as a limit, with its subtree count.
    const over = reading.limits.find((limit) => limit.overLimit)
    expect(over).toBeDefined()
    expect(over).toMatchObject({ boardId: 'b-atlas', laneName: 'Committed', limit: 1 })
    expect(over!.count).toBeGreaterThan(1)
    expect(reading.totals.inFlight).toBeGreaterThan(0)
    expect(reading.totals.overLimitColumns).toBeGreaterThan(0)

    // Narrowing to one team board keeps everything else out.
    const narrowed = wipStandupReading(seed, { boardId: 'b-atlas', now: SEED_TODAY })
    expect(narrowed.boards.map((board) => board.boardId)).toEqual(['b-atlas'])
  })

  it('ranks queue bottlenecks and rolls them up across stacked program boards', () => {
    const reading = queueBottlenecksReading(seed, { now: SEED_TODAY })
    const atlas = reading.boards.find((board) => board.boardId === 'b-atlas')!
    expect(atlas.queues.some((queue) => queue.laneName === 'Committed' && queue.overLimit)).toBe(true)
    // The second cards flow is read as its own queue, not merged into the first.
    expect(atlas.queues.some((queue) => queue.flowName === 'Support')).toBe(true)
    expect(atlas.queues.every((queue) => queue.cards.every((card) => card.inCellDays >= 0))).toBe(true)
    const committed = atlas.queues.find((queue) => queue.flowName === 'Cards' && queue.laneName === 'Committed')!
    expect(committed.count).toBe(2)
    expect(committed.wipLimit).toBe(1)
    expect(committed.overLimit).toBe(true)
    expect(committed.limitCount).toBe(2)

    // Programs that link team boards report their queue load together.
    const delivery = reading.stacks.find((stack) => stack.programId === 'b-delivery')
    expect(delivery).toBeDefined()
    expect(delivery!.linkedBoards.map((board) => board.boardId).sort()).toEqual(['b-atlas', 'b-nova'])
    expect(delivery!.queueCards).toBeGreaterThan(0)
    expect(reading.totals.queuedCards).toBeGreaterThan(0)
  })

  it('rolls up OKR completeness, health, mapped work and the coverage gaps without a score', () => {
    const reading = okrSummaryReading(seed, { now: SEED_TODAY })
    expect(reading.periods.map((period) => period.id)).toEqual(['p-fy26-q4'])
    const period = reading.periods[0]!
    expect(period.objectives.map((objective) => objective.objectiveId).sort()).toEqual([
      'obj-activation',
      'obj-efficiency',
      'obj-reliability',
    ])
    const activation = period.objectives.find((objective) => objective.objectiveId === 'obj-activation')!
    expect(activation.keyResults.map((keyResult) => keyResult.title)).toContain('Signup completion 85%')
    expect(activation.completeness?.total).toBeGreaterThan(0)
    expect(activation.initiatives.length).toBeGreaterThan(0)
    expect(activation.health.level).not.toBe('none')

    const gap = period.objectives.find((objective) => objective.objectiveId === 'obj-reliability')!
    expect(gap.coverageGap).toBe(true)
    expect(gap.completeness).toBeNull()
    expect(gap.health.level).toBe('none')
    expect(reading.gaps.unservedObjectives.map((objective) => objective.id)).toEqual(['obj-reliability'])
    expect(reading.gaps.unmappedInitiatives.map((item) => item.id)).toEqual(
      expect.arrayContaining(['init-trust', 'init-data-quality']),
    )
    expect(reading.gaps.unmappedInitiatives.every((item) => !('score' in item))).toBe(true)

    const narrowed = okrSummaryReading(seed, { periodId: 'p-fy26-q4', now: SEED_TODAY })
    expect(narrowed.periods).toHaveLength(1)
  })
})
