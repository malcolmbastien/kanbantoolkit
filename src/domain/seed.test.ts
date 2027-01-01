import { describe, expect, it } from 'vitest'
import { createSeed, SEED_TODAY } from './seed'
import { demoWorkspace } from './demo'
import { kindOf } from './flows'
import { boardInitiatives, canServeObjective, initiativeTypeId, portfolioInitiatives } from './board'
import { archiveOutcome, blockedBelow, canDepend, descendants, openDependenciesOf, rollupOf, type Graph } from './derive'
import { initiativeHealth } from './health'
import { childrenOf, effectiveStage, isLeaf, laneCardCount, placementsInOrder, topLevelLanes } from './lanes'
import { bucketsFor, flowRecord, forecastWhen, throughput, type StageMove } from './metrics'
import {
  forecastInitiativeCapacity,
  forecastInitiativesWhen,
  planningBuckets,
  planningDelivered,
  planningDeliveryStats,
  planningDeliveryTimes,
  planningInitiatives,
  planningRecords,
  planningThroughput,
  planningWindowStart,
} from './initiativePlanning'
import type { Stage } from './types'

/**
 * The demo is data, and data can be wrong in ways a type cannot catch: a card in a cell whose
 * stage its history disagrees with, an initiative placed in a section its own rollup does not
 * name, a link pointing at something that does not exist. This is the check that the dataset a
 * client will actually look at is coherent — and that the imperfections in it are the deliberate
 * ones, not accidents.
 */
const flow = (flows: { boardId: string; kind: string; id: string }[], boardId: string, kind: 'cards' | 'initiatives' = 'cards') =>
  flows.find((f) => f.boardId === boardId && f.kind === kind)!.id

const seed = createSeed()

const { items, placements, edges, links, boards, lanes } = seed
const graph: Graph = { items, edges, links, placements, lanes }
const initiativeType = initiativeTypeId(seed.issueTypes)!

const cards = items.filter((i) => i.typeId !== initiativeType)
const initiatives = items.filter((i) => i.typeId === initiativeType)
const at = (id: string) => placements.find((p) => p.itemId === id)!
const stageOf = (id: string) => effectiveStage(lanes, at(id).laneId)

describe('the demo dataset', () => {
  it('is built on the boards the app ships, with delivery stages and a discovery flow where offered', () => {
    const shared = demoWorkspace()
    expect(seed.boards.map((b) => b.id)).toEqual(shared.boards.map((b) => b.id))
    expect(seed.boards).toHaveLength(6)
    for (const board of seed.boards) {
      const cards = topLevelLanes(lanes, flow(seed.flows, board.id, 'cards'))
      const init = topLevelLanes(lanes, flow(seed.flows, board.id, 'initiatives'))
      expect(cards.map((c) => c.stage), board.name).toEqual(['committed', 'inProgress', 'done'])
      expect(init.map((c) => c.stage), board.name).toEqual(['committed', 'inProgress', 'done'])
      const discovery = seed.flows.find((f) => f.boardId === board.id && f.kind === 'discovery')
      if (board.band === 'portfolio') {
        expect(discovery, board.name).toBeUndefined()
      } else {
        expect(discovery, board.name).toBeDefined()
        expect(topLevelLanes(lanes, discovery!.id).map((c) => c.stage), board.name).toEqual([
          'ideas',
          'explore',
          'readyToCommit',
        ])
      }
    }
  })

  it('gives every board work to show, and every card a cell of its own flow', () => {
    for (const board of boards) {
      const here = boardInitiatives(graph, board.id, seed.issueTypes)
      if (board.band === 'portfolio') {
        // A portfolio holds no initiatives of its own: it reads only the outcomes mapped to its
        // objectives, wherever they live.
        expect(here, `${board.name} holds initiatives`).toHaveLength(0)
        expect(portfolioInitiatives(graph, seed.issueTypes).length, `${board.name} has no work to read`).toBeGreaterThan(0)
        expect(board.linkedWorkflows, `${board.name} links workflows`).toBeUndefined()
      } else {
        expect(here.length, `${board.name} has no initiatives`).toBeGreaterThan(0)
      }
    }
    for (const card of cards) {
      const placement = at(card.id)
      expect(placement, card.title).toBeDefined()
      expect(isLeaf(lanes, placement.laneId), `${card.title} is not in a cell`).toBe(true)
      // A card's own log ends where it sits, and its arrival stamp is that same moment.
      const moves = (card.log ?? []).filter((e) => e.kind === 'moved')
      const stage = stageOf(card.id) as Stage
      expect(moves.at(-1)?.toStage ?? 'ideas', card.title).toBe(stage)
      if (moves.length > 0) expect(placement.laneEnteredAt, card.title).toBe(moves.at(-1)!.at)
      // Resolved exactly when it is done; archived work is either delivered or explicitly unfinished.
      expect(Boolean(card.resolvedAt), card.title).toBe(stage === 'done')
      expect(Boolean(card.archived), card.title).toBe(
        Boolean(card.archivedAt) && (Boolean(card.resolvedAt) || Boolean(card.discarded)),
      )
      // And every history is in time order.
      const times = (card.log ?? []).map((e) => e.at)
      expect([...times].sort((x, y) => x - y), card.title).toEqual(times)
    }
  })

  it('places every initiative in the section its own rollup names', () => {
    for (const init of initiatives) {
      const placement = at(init.id)
      expect(kindOf(seed.flows, lanes.find((l) => l.id === placement.laneId)!.flowId), init.title).toBe('initiatives')
      expect(isLeaf(lanes, placement.laneId), init.title).toBe(true)
      // A section is derived from the work below, so the placement must agree with the rollup —
      // otherwise the initiative reads in a section it is not actually in.
      expect(stageOf(init.id), init.title).toBe(rollupOf(init.id, graph).bucket)
    }
  })

  it('holds together: no dangling reference, one parent each, a rank per cell', () => {
    const ids = new Set(items.map((i) => i.id))
    for (const placement of placements) {
      expect(ids.has(placement.itemId), placement.itemId).toBe(true)
      expect(lanes.some((l) => l.id === placement.laneId), placement.laneId).toBe(true)
    }
    // A decomposition edge is item to item; an attribution edge is objective to initiative, so it
    // is checked against the objectives instead.
    for (const edge of edges.filter((e) => e.kind === 'decomposition')) {
      expect(ids.has(edge.from) && ids.has(edge.to), `${edge.from}→${edge.to}`).toBe(true)
    }
    for (const link of links) expect(ids.has(link.from) && ids.has(link.to), `${link.from}→${link.to}`).toBe(true)
    // A dependency runs across the decomposition, never along it, and never in a loop — the
    // demo must not contain the contradiction the app refuses to create. Each link is judged
    // against the rest of the graph, since the link being checked is already in it.
    for (const link of links) {
      const others = { ...graph, links: links.filter((l) => l !== link) }
      expect(canDepend(link.to, link.from, others), `${link.to} waits on ${link.from}`).toBe(true)
    }
    const objectiveIds = new Set(seed.objectives.map((o) => o.id))
    for (const edge of edges.filter((e) => e.kind === 'attribution')) {
      expect(objectiveIds.has(edge.from) && ids.has(edge.to), `${edge.from}→${edge.to}`).toBe(true)
    }

    // One parent, at most: a decomposition is a tree.
    const parents = new Map<string, number>()
    for (const edge of edges.filter((e) => e.kind === 'decomposition')) {
      parents.set(edge.to, (parents.get(edge.to) ?? 0) + 1)
    }
    expect([...parents.entries()].filter(([, n]) => n > 1)).toEqual([])

    // A rank per cell: either a clean 0..n-1, or none at all — in which case the order is the
    // order the seed placed them in, which is what `placementsInOrder` falls back to.
    for (const lane of lanes.filter((l) => isLeaf(lanes, l.id))) {
      const ordered = placementsInOrder(placements, lane.id)
      const ranks = ordered.map((p) => p.rank)
      const clean = ranks.every((r) => r === undefined) || ranks.join() === ordered.map((_, i) => i).join()
      expect(clean, lane.name).toBe(true)
    }
  })

  it('maps objectives to root initiatives only, and leaves both coverage gaps showing', () => {
    const roots = initiatives.filter((i) => canServeObjective(i, graph, seed.issueTypes))
    expect(roots.length).toBeGreaterThanOrEqual(3)
    const mapped = new Set(edges.filter((e) => e.kind === 'attribution').map((e) => e.to))
    for (const id of mapped) {
      expect(roots.some((i) => i.id === id), `${id} is not a root initiative`).toBe(true)
    }
    // The root outcomes that serve no OKR: the deliberate gap, and an outcome with nothing below it.
    expect(roots.filter((i) => !mapped.has(i.id)).map((i) => i.id)).toEqual(['init-trust', 'init-data-quality'])
    // …and one objective is served by no initiative.
    const served = new Set(edges.filter((e) => e.kind === 'attribution').map((e) => e.from))
    expect(seed.objectives.filter((o) => !served.has(o.id)).map((o) => o.id)).toEqual(['obj-reliability'])
  })

  it('keeps the imperfections it is meant to have, so the views have something to say', () => {
    // A card waiting on another board — the boundary lane's reason to exist.
    const waiting = cards.filter((c) => openDependenciesOf(c.id, graph).length > 0)
    expect(waiting.map((c) => c.id)).toContain('st-enterprise-sso')
    const acrossBoards = waiting.filter((c) =>
      openDependenciesOf(c.id, graph).some((d) => at(d.dependency.id).boardId !== at(c.id).boardId),
    )
    expect(acrossBoards.length).toBeGreaterThan(0)

    // Blocked work, including one nobody has picked up.
    const blocked = cards.filter((c) => c.blocked)
    expect(blocked.length).toBeGreaterThanOrEqual(2)
    expect(blocked.some((c) => stageOf(c.id) === 'ideas')).toBe(true)

    // An initiative with nothing under it, and one whose only work was delivered.
    expect(initiatives.filter((i) => descendants(i.id, graph).length === 0).map((i) => i.id)).toEqual(['init-data-quality'])
    expect(stageOf('init-slo')).toBe('done')

    // The health column is a mix, not a row of identical badges: the rules have to have
    // something to find, and something to be quiet about.
    const levels = initiatives.map((i) => initiativeHealth(i.id, graph).level)
    expect(new Set(levels).size).toBeGreaterThanOrEqual(2)
    expect(levels).toContain('atRisk')
    // Work nobody owns, including one committed card.
    expect(cards.filter((c) => !c.assignees || c.assignees.length === 0).length).toBeGreaterThanOrEqual(2)
    expect(initiativeHealth('init-billing', graph).flags.map((f) => f.flag)).toContain('unowned')
    expect(cards.filter((c) => (c.checklist ?? []).length > 0).length).toBeGreaterThanOrEqual(3)
    expect(cards.filter((c) => c.targetEndDate).length).toBeGreaterThanOrEqual(10)

    // A column over its limit: the demo's WIP limits are meant to bite.
    const over = lanes.filter((l) => l.wipLimit !== undefined && laneCardCount(lanes, placements, l.id) > l.wipLimit!)
    expect(over.length).toBeGreaterThan(0)
    const atlasProgress = topLevelLanes(lanes, flow(seed.flows, 'b-atlas')).find((l) => l.stage === 'inProgress')!
    expect(childrenOf(lanes, atlasProgress.id).map((l) => l.name)).toEqual(['Dev', 'Test'])
  })

  it('labels initiatives with the board’s own categories, and leaves the team boards plain', () => {
    const categories = (boardId: string) => boards.find((b) => b.id === boardId)!.initiativeCategories ?? []
    expect(categories('b-strategy')).toEqual([])
    expect(categories('b-portfolio').map((c) => c.name)).toEqual(['Workstream', 'Enabler'])
    expect(categories('b-atlas')).toEqual([])
    for (const init of initiatives) {
      const board = boards.find((b) => b.id === at(init.id).boardId)!
      if (!init.initiativeCategoryId) continue
      expect(board.initiativeCategories?.some((c) => c.id === init.initiativeCategoryId), init.title).toBe(true)
    }
    expect(initiatives.filter((i) => i.initiativeCategoryId).length).toBeGreaterThanOrEqual(3)
    expect(boards.flatMap((b) => b.initiativeCategories ?? []).every((c) => !/^none$/i.test(c.name))).toBe(true)
  })

  it('tags its work with the board’s own labels, on cards and initiatives alike', () => {
    const tags = (boardId: string) => boards.find((b) => b.id === boardId)!.tags ?? []
    expect(tags('b-atlas').map((t) => t.name)).toEqual(['security', 'tech-debt', 'customer-facing'])
    expect(tags('b-nova').map((t) => t.name)).toEqual(['security', 'data'])
    // The same word on two boards is two different tags — the point of them being per board.
    expect(tags('b-atlas')[0].id).not.toBe(tags('b-nova')[0].id)

    const tagged = items.filter((i) => (i.tagIds ?? []).length > 0)
    expect(tagged.length).toBeGreaterThanOrEqual(8)
    // A tag belongs to the board that defines it, and no item carries one twice.
    for (const item of tagged) {
      const board = boards.find((b) => b.id === at(item.id).boardId)!
      expect(new Set(item.tagIds).size, item.title).toBe(item.tagIds!.length)
      for (const id of item.tagIds!) expect(tags(board.id).some((t) => t.id === id), item.title).toBe(true)
    }
    // Both shapes carry them: cards and initiatives.
    expect(tagged.some((i) => i.typeId === initiativeType)).toBe(true)
    expect(tagged.some((i) => i.typeId !== initiativeType)).toBe(true)
  })

  it('has a history old enough for Flow to have a shape', () => {
    const delivered = cards.filter((c) => c.resolvedAt)
    expect(delivered.length).toBeGreaterThanOrEqual(4)
    const archived = cards.filter((c) => c.archived)
    expect(archived.length).toBeGreaterThanOrEqual(2)
    const oldest = Math.min(...cards.map((c) => c.createdAt))
    const newest = Math.max(...cards.map((c) => c.resolvedAt ?? c.createdAt))
    expect(newest - oldest).toBeGreaterThan(50 * 86_400_000)
    // And the health of the whole programme is mixed, not uniformly green.
    const levels = initiatives.map((i) => blockedBelow(i.id, graph))
    expect(levels.some((n) => n > 0)).toBe(true)
  })

  it('gives team and programme boards the initiative delivery history Planning reads', () => {
    const now = SEED_TODAY
    const moves = new Map<string, StageMove[]>(
      items.map((entry) => [
        entry.id,
        (entry.log ?? [])
          .filter((line) => line.kind === 'moved' && line.toStage)
          .map((line) => ({
            at: line.at,
            to: line.toStage!,
            ...(line.fromStage ? { from: line.fromStage } : {}),
            ...(line.toLaneKind ? { kind: line.toLaneKind } : {}),
          })),
      ]),
    )
    // Every team and programme board carries delivered initiatives, so Done work and Planning
    // history are visible everywhere.
    for (const boardId of ['b-atlas', 'b-nova', 'b-lob', 'b-delivery', 'b-portfolio']) {
      const roots = planningInitiatives(graph, boardId, seed.issueTypes)
      const records = planningRecords(roots, graph, boardId, moves)
      const buckets = planningBuckets(12, records, now)
      const delivered = planningThroughput(records, buckets)
      expect(delivered.reduce((sum, n) => sum + n, 0), boardId).toBeGreaterThanOrEqual(1)
      expect(planningDelivered(records, planningWindowStart(12, now)).length, boardId).toBeGreaterThanOrEqual(1)
    }
    // The two main delivery boards have enough varied history for both forecast questions.
    for (const boardId of ['b-atlas', 'b-portfolio']) {
      const roots = planningInitiatives(graph, boardId, seed.issueTypes)
      const records = planningRecords(roots, graph, boardId, moves)
      const buckets = planningBuckets(12, records, now)
      const delivered = planningThroughput(records, buckets)
      expect(delivered.reduce((sum, n) => sum + n, 0), boardId).toBeGreaterThanOrEqual(4)
      expect(delivered.filter((n) => n > 0).length, boardId).toBeGreaterThanOrEqual(3)
      const since = planningWindowStart(12, now)
      expect(planningDelivered(records, since).length, boardId).toBeGreaterThanOrEqual(4)
      expect(planningDeliveryStats(records).n, boardId).toBeGreaterThanOrEqual(4)
      const sample = planningDeliveryTimes(records, since)
      const open = records.filter((record) => !record.archived && record.stage !== 'done' && record.stage !== 'backlog')
      expect(forecastInitiativesWhen(open.slice(0, 2), sample, now).ok, boardId).toBe(true)
      expect(
        forecastInitiativeCapacity(open.slice(0, 2), sample, now, now + 6 * 30 * 86_400_000, { planned: 1 }).ok,
        boardId,
      ).toBe(true)
    }
  })

  it('showcases every board type, flow stage and cross-view signal the demo is meant to demonstrate', () => {
    // Board bands: one of each kind.
    expect(new Set(boards.map((board) => board.band))).toEqual(new Set(['team', 'program', 'portfolio']))
    // Every board is filed in a live category and carries at least two workspace labels; every
    // non-General category and every label is used by at least two boards.
    for (const board of boards) {
      expect(seed.boardCategories.some((category) => category.id === board.boardCategoryId), board.name).toBe(true)
      expect(board.labelIds?.length ?? 0, board.name).toBeGreaterThanOrEqual(2)
      for (const labelId of board.labelIds ?? []) {
        expect(seed.boardLabels.some((label) => label.id === labelId), `${board.name}: ${labelId}`).toBe(true)
      }
    }
    const categoryUse = new Map(seed.boardCategories.map((category) => [category.id, 0]))
    const labelUse = new Map(seed.boardLabels.map((label) => [label.id, 0]))
    for (const board of boards) {
      categoryUse.set(board.boardCategoryId!, (categoryUse.get(board.boardCategoryId!) ?? 0) + 1)
      for (const labelId of board.labelIds ?? []) labelUse.set(labelId, (labelUse.get(labelId) ?? 0) + 1)
    }
    for (const category of seed.boardCategories.filter((entry) => entry.id !== 'general')) {
      expect(categoryUse.get(category.id), category.name).toBeGreaterThanOrEqual(1)
    }
    for (const [labelId, count] of labelUse) expect(count, labelId).toBeGreaterThanOrEqual(2)
    // A board with more than one cards flow beside its initiatives flow.
    const atlasCards = seed.flows.filter((f) => f.boardId === 'b-atlas' && f.kind === 'cards')
    expect(atlasCards.length).toBeGreaterThanOrEqual(2)

    // Dependencies exist both across boards and inside one board.
    const linkBoards = links.map((link) => [at(link.from).boardId, at(link.to).boardId] as const)
    expect(linkBoards.some(([from, to]) => from !== to)).toBe(true)
    expect(linkBoards.some(([from, to]) => from === to)).toBe(true)

    // Discovery options at every stage, on a team board, including one ready to send to Delivery.
    const optionStages = cards
      .filter((card) => kindOf(seed.flows, lanes.find((l) => l.id === at(card.id).laneId)!.flowId) === 'discovery')
      .map((card) => stageOf(card.id))
    expect(new Set(optionStages)).toEqual(new Set(['ideas', 'explore', 'readyToCommit']))
    expect(cards.some((card) => stageOf(card.id) === 'readyToCommit' && !card.archived)).toBe(true)

    // Exit criteria exist with a partial tick, and the criterion names an owning lane.
    const catalogs = lanes.filter((lane) => (lane.exitCriteria ?? []).length > 0)
    expect(catalogs.length).toBeGreaterThan(0)
    const partiallyTicked = cards.filter((card) => {
      const states = catalogs.flatMap((lane) => lane.exitCriteria ?? [])
      const ticked = new Set((card.criteriaChecks ?? []).map((check) => check.criterionId))
      return [...ticked].some((id) => states.some((criterion) => criterion.id === id)) && states.some((criterion) => !ticked.has(criterion.id))
    })
    expect(partiallyTicked.length).toBeGreaterThan(0)

    // Inline references, both kinds, and an external link.
    expect(items.some((item) => /\]\(user:u-/.test(item.description ?? ''))).toBe(true)
    expect(items.some((item) => /\]\(card:/.test(item.description ?? ''))).toBe(true)
    expect(items.some((item) => item.externalUrl && item.externalLabel)).toBe(true)

    // Conversation and ownership history that feeds the inbox and My work.
    const noted = items.flatMap((item) => item.log ?? []).find((entry) => entry.kind === 'noted' && (entry.mentions ?? []).length > 0)
    expect(noted, 'a note mentioning a teammate').toBeDefined()
    expect(items.flatMap((item) => item.log ?? []).some((entry) => (entry.assigneesAdded ?? []).length > 0)).toBe(true)

    // All three archive outcomes appear on first visit.
    const outcomes = new Set(items.filter((item) => item.archived).map((item) => archiveOutcome(item, graph)))
    expect(outcomes).toEqual(new Set(['completed', 'cancelled', 'discarded']))

    // The board activity drawer has a representative stream on first visit.
    expect((seed.boardActivity ?? []).length).toBeGreaterThanOrEqual(3)
  })

  it('gives Team Atlas a weekly delivery history the forecast can read on first visit', () => {
    // The demo's dates are anchored to its own today; reading the dataset against the wall clock
    // makes this assertion a countdown, and a fixed history would one day fail it for being old.
    const now = SEED_TODAY
    // The demo's own board, read the way the Flow screen reads it: every card placed on it,
    // archived ones included, with the stage its cell gives it.
    const records = cards
      .filter((card) => at(card.id).boardId === 'b-atlas')
      .map((card) => flowRecord(card, stageOf(card.id)))
    const delivered = throughput(records, bucketsFor(12, records, now))
    expect(delivered.reduce((sum, n) => sum + n, 0)).toBeGreaterThanOrEqual(8)
    expect(delivered.filter((n) => n > 0).length).toBeGreaterThanOrEqual(4)

    // A refused forecast is the bug: the first visit should see the reading, not "thin history".
    expect(forecastWhen(1, delivered, now).ok).toBe(true)
  })
})

describe('the templates the app ships', () => {
  it('describe the flows a board reads, and every lane names one of them', () => {
    for (const template of seed.boardTemplates) {
      // A template for a team carries its cards flow(s) and the initiatives flow; a program
      // carries the initiatives flow only, because a program makes no cards.
      expect(template.flows.length, template.name).toBeGreaterThanOrEqual(1)
      const kind = template.band === 'program' ? 'initiatives' : 'cards'
      expect(template.flows.some((flow) => flow.kind === kind), template.name).toBe(true)
      expect(template.flows.filter((flow) => flow.kind === 'initiatives'), template.name).toHaveLength(1)
      expect(template.flows.every((flow) => flow.kind === 'cards' || flow.kind === 'initiatives'), template.name).toBe(true)
      const keys = new Set(template.flows.map((flow) => flow.key))
      expect(template.lanes.every((lane) => keys.has(lane.flowKey)), template.name).toBe(true)
    }
    // Every template describes a board that has a design: a team or a program, never a portfolio.
    expect(seed.boardTemplates.every((template) => template.band === 'team' || template.band === 'program')).toBe(true)
  })
})
