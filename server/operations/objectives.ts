/**
 * Objectives, the people directory and the workspace's vocabulary.
 *
 * Part of the operations contract in `./shared.ts`; `../operations.ts` re-exports it.
 */

import { objectiveRollup } from '../../src/domain/derive'
import type { Edge, Item, KeyResult, Lane, Objective, Period, Placement, Stage } from '../../src/domain/types'
import type { Database } from '../db'
import { itemFromRow } from '../workspace/read'
import { readVocabulary } from '../workspace/vocabulary'
import { boundedLimit, decodeCursor, encodeCursor, ok, pageOf, type Op, type OpCaller } from './shared'
import { accessibleBoardIds, actorFromCaller } from '../board-access'

interface PageOptions {
  limit?: unknown
  cursor?: string
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const maybeText = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined)

/**
 * The graph slice for one page of objectives: only the initiatives and work below them, and only
 * placements on boards this caller can see.
 */
async function objectiveGraph(
  db: Database,
  workspaceId: string,
  objectiveIds: string[],
  boardIds: string[],
): Promise<{ edges: Edge[]; items: Item[]; placements: Placement[]; lanes: Lane[] }> {
  const roots = JSON.stringify(objectiveIds)
  const boardParams = [...boardIds]
  const marks = (offset: number) => {
    const list = boardIds.map((_, index) => `?${index + offset}`).join(', ')
    return list ? `IN (${list})` : 'IN (SELECT NULL WHERE 0)'
  }
  const visibleBoard = marks(3)
  const visibleBoardAt2 = marks(2)
  const closure = `WITH RECURSIVE
    roots(id) AS (SELECT value FROM json_each(?2)),
    attributed(id) AS (
      SELECT to_id FROM edges -- scoped by its workspace_id in the WHERE below
       WHERE workspace_id = ?1 AND kind = 'attribution' AND from_id IN (SELECT id FROM roots)
    ),
    closure(id) AS (
      SELECT id FROM attributed
      UNION
      SELECT e.to_id FROM edges e JOIN closure c ON e.from_id = c.id -- scoped by its workspace_id in the WHERE below
       WHERE e.workspace_id = ?1 AND e.kind = 'decomposition'
    )`
  const [edges, items, placements, lanes] = await Promise.all([
    db.all<{ kind: string; from_id: string; to_id: string }>(
      `${closure}
       SELECT kind, from_id, to_id FROM edges -- scoped by its workspace_id in the WHERE below
        WHERE workspace_id = ?1 AND (
          (kind = 'attribution' AND from_id IN (SELECT id FROM roots))
          OR (kind = 'decomposition' AND from_id IN (SELECT id FROM closure))
        )`,
      [workspaceId, roots],
    ),
    db.all<Record<string, unknown>>(
      `${closure}
       SELECT i.* FROM items i JOIN closure c ON c.id = i.id WHERE i.workspace_id = ?1
         AND (
           NOT EXISTS (SELECT 1 FROM placements anyp WHERE anyp.workspace_id = i.workspace_id AND anyp.item_id = i.id)
           OR EXISTS (
             SELECT 1 FROM placements vp WHERE vp.workspace_id = i.workspace_id AND vp.item_id = i.id
               AND vp.board_id ${visibleBoard}
           )
         )`,
      [workspaceId, roots, ...boardParams],
    ),
    db.all<Record<string, unknown>>(
      `${closure}
       SELECT p.id, p.board_id, p.item_id, p.lane_id, p.lane_entered_at, p.rank -- scoped by its workspace_id in the WHERE below
         FROM placements p JOIN closure c ON c.id = p.item_id
        WHERE p.workspace_id = ?1 AND p.board_id ${visibleBoard} ORDER BY p.id`,
      [workspaceId, roots, ...boardParams],
    ),
    db.all<Record<string, unknown>>(
      `SELECT id, board_id, parent_id, position, name, flow_id, stage
         FROM lanes WHERE workspace_id = ?1 AND board_id ${visibleBoardAt2} ORDER BY id`,
      [workspaceId, ...boardParams],
    ),
  ])
  return {
    edges: edges.map((row) => ({
      id: `${row.kind}:${row.from_id}:${row.to_id}`,
      kind: row.kind as Edge['kind'],
      from: row.from_id,
      to: row.to_id,
    })),
    items: items.map(itemFromRow),
    placements: placements.map((row) => ({
      id: text(row.id),
      boardId: text(row.board_id),
      itemId: text(row.item_id),
      laneId: text(row.lane_id),
      ...(typeof row.lane_entered_at === 'number' ? { laneEnteredAt: row.lane_entered_at } : {}),
      ...(typeof row.rank === 'number' ? { rank: row.rank } : {}),
    })),
    lanes: lanes.map((row) => ({
      id: text(row.id),
      boardId: text(row.board_id),
      parentId: typeof row.parent_id === 'string' ? row.parent_id : null,
      order: typeof row.position === 'number' ? row.position : 0,
      name: text(row.name),
      flowId: text(row.flow_id),
      ...(typeof row.stage === 'string' ? { stage: row.stage as Stage } : {}),
    })),
  }
}

export async function listObjectives(
  caller: OpCaller,
  options: PageOptions = {},
): Promise<Op<{ data: unknown[]; nextCursor: string | null }>> {
  const limit = boundedLimit(options.limit)
  const decoded = decodeCursor(options.cursor)
  const requested = Number(decoded ?? 0)
  const offset = Number.isInteger(requested) && requested > 0 ? requested : 0
  const rows = await caller.db.all<Record<string, unknown>>(
    // scoped by its workspace_id in the WHERE below
    `SELECT o.id, o.title, o.description, o.period_id, o.position,
            p.id AS period_row_id, p.name AS period_name, p.start AS period_start, p.end AS period_end
       FROM objectives o -- scoped by its workspace_id in the WHERE below
       LEFT JOIN periods p ON p.id = o.period_id AND p.workspace_id = o.workspace_id
      WHERE o.workspace_id = ?1
      ORDER BY o.position, o.id
      LIMIT ?2 OFFSET ?3`,
    [caller.workspaceId, limit + 1, offset],
  )
  const page = rows.slice(0, limit)
  const nextCursor = rows.length > limit ? encodeCursor(String(offset + limit)) : null
  if (page.length === 0) return ok({ data: [], nextCursor })

  const ids = page.map((row) => text(row.id))
  const boardIds = await accessibleBoardIds(actorFromCaller(caller))
  const [keyResults, graph] = await Promise.all([
    caller.db.all<{ id: string; objective_id: string; title: string }>(
      // scoped by its workspace_id in the WHERE below
      `SELECT id, objective_id, title FROM key_results
        WHERE workspace_id = ?1 AND objective_id IN (SELECT value FROM json_each(?2))
        ORDER BY id`,
      [caller.workspaceId, JSON.stringify(ids)],
    ),
    objectiveGraph(caller.db, caller.workspaceId, ids, boardIds),
  ])
  const krsByObjective = new Map<string, KeyResult[]>()
  for (const row of keyResults) {
    const list = krsByObjective.get(row.objective_id) ?? []
    list.push({ id: row.id, objectiveId: row.objective_id, title: row.title })
    krsByObjective.set(row.objective_id, list)
  }

  return ok({
    data: page.map((row) => {
      const objective: Objective = {
        id: text(row.id),
        title: text(row.title),
        ...(typeof row.description === 'string' && row.description ? { description: row.description } : {}),
        periodId: text(row.period_id),
        ...(typeof row.position === 'number' ? { order: row.position } : {}),
      }
      const periodId = maybeText(row.period_row_id)
      const period: Period | undefined = periodId
        ? {
            id: periodId,
            name: text(row.period_name),
            ...(typeof row.period_start === 'string' ? { start: row.period_start } : {}),
            ...(typeof row.period_end === 'string' ? { end: row.period_end } : {}),
          }
        : undefined
      return {
        id: objective.id,
        title: objective.title,
        ...(objective.description ? { description: objective.description } : {}),
        periodId: objective.periodId,
        period: period ?? null,
        ...(objective.order !== undefined ? { order: objective.order } : {}),
        completeness: objectiveRollup(objective.id, { items: graph.items, edges: graph.edges, links: [], placements: graph.placements, lanes: graph.lanes }) ?? null,
        keyResults: (krsByObjective.get(objective.id) ?? []).map((kr) => ({ id: kr.id, title: kr.title })),
      }
    }),
    nextCursor,
  })
}

export async function listPeople(caller: OpCaller, options: PageOptions = {}) {
  const limit = boundedLimit(options.limit)
  const cursor = decodeCursor(options.cursor)
  const params: unknown[] = [caller.workspaceId]
  let where = 'workspace_id = ?1'
  if (cursor) {
    params.push(cursor)
    where += ` AND id > ?${params.length}`
  }
  params.push(limit + 1)
  const rows = await caller.db.all<{ id: string; name: string; avatar_url: string | null }>(
    // scoped by its workspace_id through ${where}
    `SELECT id, name, avatar_url FROM people WHERE ${where} ORDER BY id LIMIT ?${params.length}`,
    params,
  )
  const data = rows.map((row) => ({
    id: row.id,
    name: row.name,
    ...(row.avatar_url ? { avatarUrl: row.avatar_url } : {}),
  }))
  return ok(pageOf(data, limit))
}

export async function whoami(caller: OpCaller) {
  return ok({
    user: {
      id: caller.user.id,
      name: caller.user.name,
      email: caller.user.email,
      ...(caller.user.avatarUrl ? { avatarUrl: caller.user.avatarUrl } : {}),
    },
    role: caller.role,
    scopes: caller.scopes,
    token: { id: caller.tokenId, ...(caller.tokenName ? { name: caller.tokenName } : {}) },
    workspaceId: caller.workspaceId,
  })
}

export async function getVocabulary(caller: OpCaller) {
  return ok(await readVocabulary(caller.db, caller.workspaceId))
}
