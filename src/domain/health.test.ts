import { describe, expect, it } from 'vitest'
import { initiativeHealth, HEALTH_META } from './health'
import { rollupOf, type Graph } from './derive'
import { STALE_AFTER_DAYS } from './filters'
import { dueDay } from './due'
import type { Edge, Item, ItemLink, Lane, Placement, Stage } from './types'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 9, 17, 12)

const card = (id: string, patch: Partial<Item> = {}): Item => ({
  id,
  title: id,
  typeId: 't-story',
  createdAt: NOW - 60 * DAY,
  ...patch,
})

const edge = (from: string, to: string): Edge => ({ id: `${from}-${to}`, kind: 'decomposition', from, to })
const link = (from: string, to: string): ItemLink => ({ id: `${from}->${to}`, from, to })

/** A board whose cards workflow has one cell per stage, so a card's stage is its lane's. */
const lane = (id: string, stage: Stage): Lane => ({ id, boardId: 'b', parentId: 'root', order: 0, name: id, stage, flowId: 'f' })
const at = (itemId: string, laneId: string, enteredAt?: number): Placement => ({
  id: `p-${itemId}`,
  boardId: 'b',
  itemId,
  laneId,
  ...(enteredAt ? { laneEnteredAt: enteredAt } : {}),
})

/**
 * An initiative with three cards below it, all committed and owned, last moved yesterday — the
 * shape that should raise nothing at all.
 */
function healthy(): Graph {
  return {
    items: [
      card('init', { typeId: 't-initiative', assignees: ['u-1'] }),
      card('a', { assignees: ['u-1'] }),
      card('b', { assignees: ['u-2'] }),
      card('c', { assignees: ['u-2'] }),
    ],
    edges: [edge('init', 'a'), edge('init', 'b'), edge('init', 'c')],
    links: [],
    placements: [at('a', 'ip', NOW - DAY), at('b', 'ip', NOW - 2 * DAY), at('c', 'ns', NOW - 3 * DAY)],
    lanes: [lane('ip', 'inProgress'), lane('ns', 'notStarted'), lane('done', 'done')],
  }
}

describe('initiative health', () => {
  it('finds nothing to say about work that is moving, owned and unblocked', () => {
    const h = initiativeHealth('init', healthy(), NOW)
    expect(h.level).toBe('healthy')
    expect(h.flags).toEqual([])
    expect(HEALTH_META.healthy.label).toBe('On track')
  })

  it('raises a risk for blocked work below, and clears it when the block goes', () => {
    const graph = healthy()
    graph.items[2] = { ...graph.items[2], blocked: true, blockedReason: 'waiting on legal' }
    const h = initiativeHealth('init', graph, NOW)
    expect(h.level).toBe('atRisk')
    expect(h.flags.map((f) => f.flag)).toEqual(['blocked'])
    expect(h.flags[0].label).toBe('1 blocked')
    expect(h.flags[0].why).toBe('“b” below is blocked — waiting on legal')

    // The block lifted: the rule stops speaking, because the state it reads stopped saying so.
    graph.items[2] = { ...graph.items[2], blocked: false }
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])
  })

  it('raises a late start when a leaf’s planned start passed before it began', () => {
    const graph = healthy()
    // c is Not Started; give it a planned start before today.
    graph.items[3] = { ...graph.items[3], targetStartDate: '2026-10-01' }
    const late = initiativeHealth('init', graph, NOW)
    expect(late.flags.map((f) => f.flag)).toEqual(['lateStart'])
    expect(late.flags[0].label).toBe('1 late start')
    expect(late.flags[0].items).toEqual(['c'])
    expect(late.flags[0].why).toContain('past a planned start')

    // Once it begins, the plan is no longer the finding.
    graph.placements = graph.placements.map((p) => (p.itemId === 'c' ? { ...p, laneId: 'ip' } : p))
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])

    // A start still ahead says nothing either.
    graph.placements = graph.placements.map((p) => (p.itemId === 'c' ? { ...p, laneId: 'ns' } : p))
    graph.items[3] = { ...graph.items[3], targetStartDate: '2026-11-01' }
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])
  })

  it('raises the initiative’s own late start when its planned start passed before it began', () => {
    const graph = healthy()
    // Every leaf is Not Started, so the initiative itself has not begun.
    graph.placements = graph.placements.map((p) => ({ ...p, laneId: 'ns' }))
    graph.items[0] = { ...graph.items[0], targetStartDate: '2026-10-01' }
    const late = initiativeHealth('init', graph, NOW)
    expect(late.flags.map((f) => f.flag)).toEqual(['ownLateStart'])
    expect(late.flags[0]).toMatchObject({ label: 'Late start', tone: 'watch' })
    expect(late.flags[0].why).toContain('passed and it has not started')
    expect(late.level).toBe('watch')

    // Starting the work clears it even though the planned day has passed.
    graph.placements = graph.placements.map((p) => (p.itemId === 'a' ? { ...p, laneId: 'ip' } : p))
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])

    // A future start says nothing, and a finished initiative keeps no warnings.
    graph.placements = graph.placements.map((p) => ({ ...p, laneId: 'ns' }))
    graph.items[0] = { ...graph.items[0], targetStartDate: '2026-11-01' }
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])
    graph.items[0] = { ...graph.items[0], targetStartDate: '2026-10-01' }
    graph.placements = graph.placements.map((p) => ({ ...p, laneId: 'done' }))
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])
  })

  it('keeps the initiative’s own promises and blocker in health without warning on dependents', () => {
    const graph = healthy()
    graph.placements = graph.placements.map((p) => ({ ...p, laneId: 'ns' }))
    graph.items[0] = {
      ...graph.items[0],
      blocked: true,
      blockedReason: 'Waiting for legal',
      targetStartDate: '2026-10-01',
      targetEndDate: '2026-10-30',
      dueDate: '2026-10-10',
    }
    graph.items.push(card('dependent', { dueDate: '2026-12-01' }))
    graph.links = [link('init', 'dependent')]
    const flags = initiativeHealth('init', graph, NOW).flags
    expect(flags.map((f) => f.flag)).toEqual([
      'ownBlocked',
      'ownOverdue',
      'ownLateStart',
      'ownDueBeforeTarget',
    ])
    expect(flags[0]).toMatchObject({ label: 'Blocked', why: 'Blocked — Waiting for legal', tone: 'risk' })
    expect(flags[1]).toMatchObject({
      label: 'Overdue',
      tone: 'risk',
      why: "This initiative's due date (2026-10-10) has passed",
    })
    expect(flags[2]).toMatchObject({ label: 'Late start', tone: 'watch' })
    expect(flags[3].label).toBe('Due before target')
    expect(flags[3].why).toContain('falls before its planned finish')
    expect(flags[3].why).not.toContain('plan would finish')
    // Items that depend on the initiative are read on those items, not raised here as a warning.
    expect(flags.some((flag) => /depend/i.test(flag.label))).toBe(false)
    expect(initiativeHealth('init', graph, NOW).level).toBe('atRisk')

    // A promise inside the week is Due soon; once the target and promise line up, both clear.
    graph.items[0] = {
      ...graph.items[0],
      blocked: false,
      targetStartDate: '2026-10-01',
      targetEndDate: '2026-10-15',
      dueDate: '2026-10-20',
    }
    graph.links = []
    const soon = initiativeHealth('init', graph, NOW).flags
    expect(soon.map((f) => f.flag)).toEqual(['ownDueSoon', 'ownLateStart'])
    expect(soon[0]).toMatchObject({ label: 'Due soon', tone: 'watch' })
    expect(soon[0].why).toContain('in 3 days')

    // A no-work initiative still carries its own late start; it just has no rollup findings.
    const empty: Graph = {
      items: [card('init', { typeId: 't-initiative', targetStartDate: '2026-10-01' })],
      edges: [],
      links: [],
      placements: [at('init', 'backlog', NOW - DAY)],
      lanes: [lane('backlog', 'backlog')],
    }
    expect(initiativeHealth('init', empty, NOW).flags.map((f) => f.flag)).toEqual(['ownLateStart'])
  })

  it('rolls up overdue and due-before-target promises from the work below', () => {
    const graph = healthy()
    // a is due before its planned finish, and that due day has passed by NOW.
    graph.items[1] = {
      ...graph.items[1],
      dueDate: '2026-10-10',
      targetEndDate: '2026-10-30',
    }
    const h = initiativeHealth('init', graph, NOW)
    expect(h.level).toBe('atRisk')
    expect(h.flags.map((f) => f.flag)).toEqual(['overdue', 'dueBeforeTarget'])
    expect(h.flags[0]).toMatchObject({
      label: '1 overdue',
      tone: 'risk',
      why: '“a” below is overdue — its due date (2026-10-10) has passed',
      items: ['a'],
      refs: [{ id: 'a', title: 'a' }],
    })
    expect(h.flags[1]).toMatchObject({
      label: '1 due before target',
      tone: 'watch',
      why: `“a” below has a due date (${dueDay('2026-10-10')}) before its planned finish (${dueDay('2026-10-30')})`,
      items: ['a'],
      refs: [{ id: 'a', title: 'a' }],
    })

    // A second item adds to the count and drops the single-item name.
    graph.items[2] = { ...graph.items[2], dueDate: '2026-10-09' }
    const many = initiativeHealth('init', graph, NOW).flags
    expect(many.find((f) => f.flag === 'overdue')).toMatchObject({
      label: '2 overdue',
      why: '2 items below are past their due date',
      items: ['a', 'b'],
    })

    // Moving the promises out of the past and before the plan clears both readings.
    graph.items[1] = { ...graph.items[1], dueDate: '2026-11-01' }
    graph.items[2] = { ...graph.items[2], dueDate: '2026-11-01' }
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])
  })

  it('does not count discarded work in a live parent, and says so', () => {
    const graph = healthy()
    graph.items[1] = { ...graph.items[1], archived: true, discarded: true }

    const h = initiativeHealth('init', graph, NOW)
    expect(h.flags.map((f) => f.flag)).toEqual(['discarded'])
    expect(h.flags[0].label).toBe('1 discarded')
    expect(h.flags[0].why).toContain('not counted in progress')
    expect(h.flags[0].items).toEqual(['a'])
    // The live plan is the two leaves that remain; the discarded one is history.
    expect(rollupOf('init', graph).total).toBe(2)
  })

  it('raises a risk for work waiting on something not done', () => {
    const graph = healthy()
    graph.links = [link('init-gateway', 'b')]
    // A dependency is judged by the *dependency's* own cell — the same rule the board reads when
    // it decides whether a waiting pin is a planning risk or a live blockage.
    graph.items.push(card('init-gateway', { typeId: 't-initiative' }))
    graph.placements.push(at('init-gateway', 'ns', NOW - DAY))

    const h = initiativeHealth('init', graph, NOW)
    expect(h.flags.map((f) => f.flag)).toEqual(['waiting'])
    expect(h.flags[0].label).toBe('1 waiting')
    expect(h.level).toBe('atRisk')

    // The dependency delivered: nothing waits any more.
    graph.placements = graph.placements.map((p) => (p.itemId === 'init-gateway' ? { ...p, laneId: 'done' } : p))
    expect(initiativeHealth('init', graph, NOW).flags.map((f) => f.flag)).toEqual([])
  })

  it('calls committed work stale only when the clock says nothing has moved, and never guesses', () => {
    const graph = healthy()
    graph.placements = graph.placements.map((p) => ({ ...p, laneEnteredAt: NOW - 30 * DAY }))
    const stale = initiativeHealth('init', graph, NOW)
    expect(stale.flags.map((f) => f.flag)).toEqual(['stale'])
    expect(stale.flags[0].label).toBe('Stale 30d')
    expect(stale.level).toBe('watch') // a watch, not a hard stop: nobody has said it is stuck

    // One card moving resets it: the newest arrival governs, not the oldest.
    graph.placements = graph.placements.map((p) => (p.itemId === 'b' ? { ...p, laneEnteredAt: NOW - DAY } : p))
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])

    // No stamps at all is unknown, not stale — the clock is optional on purpose.
    graph.placements = graph.placements.map((p) => ({ ...p, laneEnteredAt: undefined }))
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])

    // And a delivered initiative is not "Stale" anything, however long ago it stopped.
    graph.placements = graph.placements.map((p) => ({ ...p, laneEnteredAt: NOW - 30 * DAY, laneId: 'done' }))
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])
  })

  it('raises uncovered work and committed-over-uncommitted, and says nothing about an empty initiative', () => {
    // Nobody on the committed cards below.
    const unowned = healthy()
    unowned.items = unowned.items.map((i) => ({ ...i, assignees: [] }))
    expect(initiativeHealth('init', unowned, NOW).flags.map((f) => f.flag)).toEqual(['unowned'])
    expect(initiativeHealth('init', unowned, NOW).flags[0].label).toBe('2 unowned')

    // Nothing underneath at all is a state, not a finding: no badge, and no level.
    const empty: Graph = { ...healthy(), edges: [], placements: [] }
    const h = initiativeHealth('init', empty, NOW)
    expect(h.flags).toEqual([])
    expect(h.level).toBe('healthy')

    // Committed over uncommitted inventory — the anomaly the card warns about, said once.
    const over = healthy()
    over.placements = over.placements.map((p) => (p.itemId === 'c' ? { ...p, laneId: 'backlog' } : p))
    over.lanes = [...over.lanes, lane('backlog', 'backlog')]
    const flags = initiativeHealth('init', over, NOW).flags
    expect(flags.map((f) => f.flag)).toEqual(['uncommitted'])
    expect(flags[0].label).toBe('1 backlog')
    expect(flags[0].why).toContain('still in Backlog')
  })

  it('names the cards each flag found, and the number in the badge is that list’s length', () => {
    // One card for each rule that is about particular cards: blocked, waiting, unowned, and still
    // in Backlog under a committed initiative.
    const graph = healthy()
    graph.items.push(card('d', { assignees: ['u-1'] }))
    graph.edges.push(edge('init', 'd'))
    graph.placements.push(at('d', 'backlog', NOW - DAY))
    graph.lanes = [...graph.lanes, lane('backlog', 'backlog')]
    graph.items[2] = { ...graph.items[2], blocked: true } // b
    // c is moved into In Progress before its owner is removed: not-started work is not unowned.
    graph.placements = graph.placements.map((p) => (p.itemId === 'c' ? { ...p, laneId: 'ip' } : p))
    graph.items[3] = { ...graph.items[3], assignees: [] } // c — nobody on it
    graph.items.push(card('gate', { typeId: 't-initiative' }))
    graph.placements.push(at('gate', 'ns', NOW - DAY))
    graph.links = [link('gate', 'a')] // a waits on the gate, which is not done

    const flags = initiativeHealth('init', graph, NOW).flags
    const by = Object.fromEntries(flags.map((f) => [f.flag, f]))
    expect(by.blocked.items).toEqual(['b'])
    expect(by.waiting.items).toEqual(['a'])
    expect(by.waiting.why).toBe('“a” below waits on “gate” — not done yet')
    expect(by.waiting.refs).toEqual([
      { id: 'a', title: 'a' },
      { id: 'gate', title: 'gate' },
    ])
    expect(by.unowned.items).toEqual(['c'])
    expect(by.unowned.why).toBe('“c” below is in progress with no owner')
    expect(by.uncommitted.items).toEqual(['d'])
    expect(by.uncommitted.why).toBe('“d” below is still in Backlog while this initiative is committed')
    // The count in the badge and the cards it points at are the same fact, so they cannot drift.
    for (const f of flags) {
      if (!f.items) continue
      expect(f.label.startsWith(String(f.items.length)), f.flag).toBe(true)
    }
  })

  it('names no cards for the rule about the shape of the whole', () => {
    // "Nothing has moved for nine days" is a statement about all the work below, not a list of it.
    const graph = healthy()
    graph.placements = graph.placements.map((p) => ({ ...p, laneEnteredAt: NOW - (STALE_AFTER_DAYS + 1) * DAY }))
    const shaped = initiativeHealth('init', graph, NOW).flags
    expect(shaped.map((f) => f.flag)).toEqual(['stale'])
    for (const f of shaped) expect(f.items).toBeUndefined()

    // An initiative with nothing under it raises nothing at all, so there is nothing to name.
    expect(initiativeHealth('init', { ...healthy(), edges: [], placements: [] }, NOW).flags).toEqual([])
  })

  it('says when the work below is planned to end after the initiative does', () => {
    const graph = healthy()
    // The work below, against the initiative's own date: the one arithmetic warning there is.
    graph.items[0] = { ...graph.items[0], targetEndDate: '2026-10-30' }
    graph.items[1] = { ...graph.items[1], targetEndDate: '2026-11-15' }
    const late = initiativeHealth('init', graph, NOW)
    expect(late.flags.map((f) => f.flag)).toEqual(['outlasted'])
    expect(late.flags[0].why).toBe('“a” below is planned to end after this initiative')

    // Push the initiative's own deadline past it and that clears too.
    graph.items[0] = { ...graph.items[0], targetEndDate: '2026-12-31' }
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])

    // Work that is already delivered is not "due after" anything — even when it is the only
    // dated card below.
    graph.items[1] = { ...graph.items[1], resolvedAt: NOW - DAY }
    graph.placements = graph.placements.map((p) => (p.itemId === 'a' ? { ...p, laneId: 'done' } : p))
    expect(initiativeHealth('init', graph, NOW).flags).toEqual([])

    // Neither rule fires on an initiative with nothing below it.
    const empty: Graph = { ...graph, edges: [], placements: [] }
    expect(initiativeHealth('init', empty, NOW).flags).toEqual([])
  })

  it('lists the risks before the things to watch, and counts both in the level', () => {
    const graph = healthy()
    graph.items[2] = { ...graph.items[2], blocked: true }
    graph.placements = graph.placements.map((p) => ({ ...p, laneEnteredAt: NOW - 40 * DAY }))
    const h = initiativeHealth('init', graph, NOW)
    expect(h.flags.map((f) => f.flag)).toEqual(['blocked', 'stale'])
    expect(h.flags.map((f) => f.tone)).toEqual(['risk', 'watch'])
    expect(h.level).toBe('atRisk')
  })
})
