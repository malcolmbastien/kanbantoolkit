/**
 * Cards and initiatives: the read, the create, the edit, dependencies, moves and mapping.
 *
 * Part of the operations contract in `./shared.ts`; `../operations.ts` re-exports it.
 */

import { canDepend, decompositionParent, inDiscovery, rollupOf } from '../../src/domain/derive'
import { boardCardTypeId, boardTags, canRetype, canServeObjective, canSetParent, defaultDropLane, isInitiativeItem, NONE_TYPE_ID } from '../../src/domain/board'
import { moveCard, moveInitiative } from '../../src/domain/move'
import { promoteToInitiative } from '../../src/domain/promote'
import { commitOption } from '../../src/domain/commit'
import { placementsInOrder } from '../../src/domain/lanes'
import { kindOf } from '../../src/domain/flows'
import { safeExternalUrl } from '../../src/domain/externalLink'
import { isIsoDay, targetWindowReversed } from '../../src/domain/dates'
import { itemFromRow, readItem } from '../workspace/read'
import { appliedItemOf, writeItemAndPlacements } from '../workspace/write'
import { requestFingerprint } from '../fingerprint'
import { emitItemChange, emitObjectiveMapping } from '../events'
import { parseItem } from '../workspace/validate'
import { auditWrite, boardActivityWrites, boundedLimit, compactItem, decodeCursor, editedEntry, heldFromAgent, itemBoardIds, newId, no, ok, pageOf, type Op, type OpCaller } from './shared'
import type { Item, ItemLogEntry, Placement } from '../../src/domain/types'
import { ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, anyItemOnArchivedBoard, boardIsArchived, itemOnArchivedBoard } from '../workspace/archived'
import { actorFromCaller, canBoardActor, canItemActor, readCallerWorkspace, accessibleBoardIds } from '../board-access'

/** Who is acting: resolved from a bearer token, never from a request body. */

export interface ItemFilters {
  boardId?: string
  laneId?: string
  typeId?: string
  q?: string
  updatedSince?: string
  includeArchived?: boolean
  /** A person's id, or `me` for the token's owner. */
  assignee?: string
  /** Only items nobody is assigned to. */
  unassigned?: boolean
  /** Only blocked items, or only items that are not blocked. */
  blocked?: boolean
  /** `YYYY-MM-DD`: only items promised for that day or earlier. Items with no due date are left out. */
  dueBefore?: string
  /** One or more delivery or discovery stages — the stage the cell inherits. */
  stage?: string
  limit?: unknown
  cursor?: string
}

const STAGES = ['ideas', 'explore', 'readyToCommit', 'committed', 'inProgress', 'done', 'backlog', 'notStarted'] as const

function parseStages(value: string | undefined): Op<string[]> {
  if (value === undefined || value.trim() === '') return ok([])
  const asked = value
    .split(',')
    .map((stage) => stage.trim())
    .filter(Boolean)
  const unknown = asked.filter((stage) => !(STAGES as readonly string[]).includes(stage))
  if (unknown.length) {
    return no(422, 'invalid', `\`stage\` takes ${STAGES.join(', ')}`, { field: 'stage', unknown })
  }
  return ok(asked)
}

export async function listItems(caller: OpCaller, filters: ItemFilters): Promise<Op<{ data: ReturnType<typeof compactItem>[]; nextCursor: string | null }>> {
  const limit = boundedLimit(filters.limit)
  const cursor = decodeCursor(filters.cursor)
  const stages = parseStages(filters.stage)
  if (!stages.ok) return stages
  if (filters.assignee !== undefined && filters.assignee !== 'me' && !filters.assignee.trim()) {
    return no(422, 'invalid', '`assignee` must be a person id, or `me`', { field: 'assignee' })
  }
  const actor = actorFromCaller(caller)
  const boardIds = await accessibleBoardIds(actor)
  if (filters.boardId && !boardIds.includes(filters.boardId)) {
    return no(404, 'not_found', 'no such board')
  }
  const params: unknown[] = [caller.workspaceId]
  const ctes: string[] = []
  // A lane's subtree: "in Done" means the column, not one cell of a split. The recursive walk
  // stays in the database, scoped to this workspace, so the listing never loads the tree to filter
  // one page of cards.
  if (filters.laneId) {
    params.push(filters.laneId)
    ctes.push(`subtree(id) AS (
         SELECT id FROM lanes WHERE workspace_id = ?1 AND id = ?${params.length}
         UNION ALL
         -- scoped by the workspace_id the CTE is seeded with and every step repeats
         SELECT lane.id FROM lanes lane JOIN subtree ON lane.parent_id = subtree.id
          WHERE lane.workspace_id = ?1
       )`)
  }
  if (stages.value.length) {
    // Every root column is typed; a cell under one inherits that stage, so seeding the roots that
    // match and walking down is the `effectiveStage` rule in SQL.
    const start = params.length + 1
    for (const stage of stages.value) params.push(stage)
    const marks = stages.value.map((_, index) => `?${start + index}`).join(', ')
    ctes.push(`staged(id) AS (
         SELECT id FROM lanes WHERE workspace_id = ?1 AND parent_id IS NULL AND stage IN (${marks})
         UNION ALL
         -- scoped by the workspace_id the CTE is seeded with and every step repeats
         SELECT lane.id FROM lanes lane JOIN staged ON lane.parent_id = staged.id
          WHERE lane.workspace_id = ?1
       )`)
  }

  const where: string[] = ['i.workspace_id = ?1']
  const boardMarks = boardIds.map((id) => {
    params.push(id)
    return `?${params.length}`
  })
  if (boardMarks.length === 0) {
    where.push('1 = 0')
  } else {
    where.push(`(
      NOT EXISTS (SELECT 1 FROM placements anyp WHERE anyp.workspace_id = i.workspace_id AND anyp.item_id = i.id)
      OR EXISTS (
        SELECT 1 FROM placements vp WHERE vp.workspace_id = i.workspace_id AND vp.item_id = i.id
           AND vp.board_id IN (${boardMarks.join(', ')})
      )
    )`)
  }
  if (!filters.includeArchived) where.push('(i.archived IS NULL OR i.archived = 0)')
  if (filters.boardId) {
    params.push(filters.boardId)
    where.push(`p.board_id = ?${params.length}`)
  }
  if (filters.laneId) where.push('p.lane_id IN (SELECT id FROM subtree)')
  if (stages.value.length) where.push('p.lane_id IN (SELECT id FROM staged)')
  if (filters.typeId) {
    params.push(filters.typeId)
    where.push(`i.type_id = ?${params.length}`)
  }
  if (filters.assignee !== undefined) {
    const assignee = filters.assignee === 'me' ? caller.user.id : filters.assignee
    params.push(assignee)
    // The column is the item's own list, written as JSON; `json_each` asks the array rather than a
    // string that happens to contain the id.
    where.push(`(i.assignees IS NOT NULL AND EXISTS (SELECT 1 FROM json_each(i.assignees) WHERE json_each.value = ?${params.length}))`)
  }
  if (filters.unassigned) where.push("(i.assignees IS NULL OR i.assignees = '[]')")
  if (filters.blocked === true) where.push('i.blocked = 1')
  if (filters.blocked === false) where.push('(i.blocked IS NULL OR i.blocked = 0)')
  if (filters.dueBefore) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(filters.dueBefore)) {
      return no(422, 'invalid', '`dueBefore` must be YYYY-MM-DD', { field: 'dueBefore' })
    }
    params.push(filters.dueBefore)
    where.push(`i.due_date IS NOT NULL AND i.due_date <= ?${params.length}`)
  }
  if (filters.q?.trim()) {
    // `searchHits` matches title, description and the notes on the card; this is the same set,
    // asked in SQL. `instr` is literal, so a percent sign in a query is a percent sign.
    params.push(filters.q.trim().toLowerCase())
    const needle = `?${params.length}`
    where.push(
      `(instr(lower(i.title), ${needle}) > 0
        OR instr(lower(coalesce(i.description, '')), ${needle}) > 0
        OR EXISTS (
          -- A description's # card reference matches the target's current title, not only its
          -- stored fallback label; scoped by its workspace_id against the item's.
          SELECT 1 FROM items referred
           WHERE referred.workspace_id = i.workspace_id
             AND instr(lower(referred.title), ${needle}) > 0
             AND instr(coalesce(i.description, ''), '](card:' || referred.id || ')') > 0
        )
        OR EXISTS (
          -- scoped by its item, which the listing has already scoped to this workspace
          SELECT 1 FROM item_log note
           WHERE note.item_id = i.id AND note.kind = 'noted'
             AND instr(lower(coalesce(note.note, '')), ${needle}) > 0
        ))`,
    )
  }
  if (filters.updatedSince) {
    const at = new Date(filters.updatedSince)
    if (Number.isNaN(at.getTime())) return no(422, 'invalid', '`updatedSince` must be an ISO timestamp')
    params.push(at.toISOString())
    where.push(`EXISTS (SELECT 1 FROM changes c WHERE c.item_id = i.id AND c.at > ?${params.length})`)
  }
  if (cursor) {
    params.push(cursor)
    where.push(`i.id > ?${params.length}`)
  }
  params.push(limit + 1)

  // The placement a listing names is the last one read, which is the one `readWorkspace` handed the
  // in-memory version (`ORDER BY id` and a map that overwrote). `MAX(p2.id)` is that rule in SQL,
  // restricted to placements on boards this caller may see.
  const limitMark = `?${params.length}`
  const placementParams = [...params]
  const placementMarks = boardIds.map((id) => {
    placementParams.push(id)
    return `?${placementParams.length}`
  })
  const cte = ctes.length ? `WITH RECURSIVE ${ctes.join(', ')} ` : ''
  const rows = await caller.db.all<Record<string, unknown> & { id: string }>(
    `${cte}SELECT i.*,
            p.id AS placement_id,
            p.board_id AS placement_board_id,
            p.lane_id AS placement_lane_id,
            p.rank AS placement_rank
       -- scoped by its workspace_id: every join and the WHERE name it
       FROM items i
       LEFT JOIN placements p ON p.id = (
         -- scoped by the workspace_id the item row carries and this subquery repeats
         SELECT MAX(p2.id) FROM placements p2
          WHERE p2.item_id = i.id AND p2.workspace_id = i.workspace_id
            ${placementMarks.length ? `AND p2.board_id IN (${placementMarks.join(', ')})` : 'AND 1 = 0'}
       )
      WHERE ${where.join(' AND ')}
      ORDER BY i.id
      LIMIT ${limitMark}`,
    placementParams,
  )

  const answered = rows.map((row) => {
    const item = itemFromRow(row)
    const placement = row.placement_id
      ? {
          id: String(row.placement_id),
          boardId: String(row.placement_board_id),
          itemId: item.id,
          laneId: String(row.placement_lane_id),
          ...(typeof row.placement_rank === 'number' ? { rank: row.placement_rank } : {}),
        }
      : undefined
    return compactItem(item, placement)
  })
  return ok(pageOf(answered, limit))
}

export async function getItem(caller: OpCaller, itemId: string) {
  const state = await readCallerWorkspace(caller)
  const item = state.items.find((i) => i.id === itemId)
  if (!item) return no(404, 'not_found', 'no such item')
  return ok({
    ...compactItem(item),
    description: item.description ?? '',
    parentId: decompositionParent(item.id, state.edges) ?? null,
    placements: state.placements
      .filter((p) => p.itemId === item.id)
      .map((p) => ({ boardId: p.boardId, laneId: p.laneId, rank: p.rank ?? 0 })),
    // A dependency runs from the work waited on to the work that waits. Both directions are named,
    // because a plan asks both "what am I waiting for?" and "what is waiting on me?".
    dependsOn: state.links.filter((link) => link.to === item.id).map((link) => link.from),
    blocks: state.links.filter((link) => link.from === item.id).map((link) => link.to),
    rollup: rollupOf(item.id, state),
    log: item.log ?? [],
  })
}

export interface NewItemInput {
  id?: unknown
  boardId?: unknown
  laneId?: unknown
  typeId?: unknown
  title?: unknown
  description?: unknown
  parentId?: unknown
  size?: unknown
  priority?: unknown
  assignees?: unknown
  tagIds?: unknown
  targetStartDate?: unknown
  targetEndDate?: unknown
  dueDate?: unknown
  externalLabel?: unknown
  externalUrl?: unknown
}

/** A date field from a request body: a real calendar day, null to clear, or absent. */
function dayInput(
  name: 'targetStartDate' | 'targetEndDate' | 'dueDate',
  value: unknown,
): Op<string | undefined> {
  if (value === undefined || value === null) return ok(undefined)
  if (typeof value !== 'string' || !isIsoDay(value)) {
    return no(422, 'invalid', `\`${name}\` must be a real YYYY-MM-DD day or null`, { field: name })
  }
  return ok(value)
}

export async function createItem(caller: OpCaller, body: NewItemInput, key?: string) {
  const fingerprint = key ? await requestFingerprint('item.create', body) : undefined
  // A replayed create answers with what it created, but the same key with another body conflicts.
  if (key) {
    const applied = await appliedItemOf(caller.db, key)
    if (applied) {
      if (applied.fingerprint !== fingerprint) {
        return no(409, 'idempotency_conflict', 'this idempotency key was used for a different request')
      }
      const existing = await readItem(caller.db, applied.itemId, caller.workspaceId)
      if (existing) return ok({ item: compactItem(existing), replayed: true })
    }
  }

  // Creating a card needs the board, its lanes and the vocabulary — never another card's history.
  const state = await readCallerWorkspace(caller, { history: false })
  const board = state.boards.find((b) => b.id === String(body.boardId ?? ''))
  if (!board) return no(422, 'invalid', '`boardId` must be a board on this instance', { field: 'boardId' })
  if (!(await canBoardActor(actorFromCaller(caller), board.id, 'item.write'))) {
    return no(403, 'role_forbidden', 'you cannot edit cards on this board')
  }
  if (board.archived) return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { boardId: board.id })

  const id = typeof body.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(body.id) ? body.id : newId()
  if (state.items.some((i) => i.id === id)) return no(409, 'conflict', 'an item with that id already exists')

  const laneParam = typeof body.laneId === 'string' ? body.laneId : undefined
  const lane = laneParam
    ? state.lanes.find((l) => l.id === laneParam && l.boardId === board.id)
    : defaultDropLane(board, state.flows, state.lanes, board.id)
  if (!lane) {
    return no(422, 'invalid', laneParam ? 'that lane is not on this board' : 'this board has no cell to put a card in', { field: 'laneId' })
  }
  const laneKind = kindOf(state.flows, lane.flowId)

  const initiativeType = state.issueTypes.find((t) => t.name === 'Initiative')?.id
  // A discovery option defaults to None; a delivery card keeps the board's default card type.
  const typeId =
    typeof body.typeId === 'string'
      ? body.typeId
      : laneKind === 'discovery'
        ? NONE_TYPE_ID
        : boardCardTypeId(board, state.issueTypes)
  if (!typeId || !state.issueTypes.some((t) => t.id === typeId)) {
    return no(422, 'invalid', '`typeId` must be an issue type on this instance', { field: 'typeId' })
  }
  const initiative = typeId === initiativeType
  if (laneKind !== (initiative ? 'initiatives' : laneKind === 'discovery' ? 'discovery' : 'cards')) {
    return no(
      422,
      'wrong_workflow',
      initiative
        ? 'an initiative is placed in the initiatives workflow, not in a card lane'
        : 'a card is placed in a cards or discovery flow, not in an initiatives cell',
    )
  }

  const parentId = typeof body.parentId === 'string' ? body.parentId : undefined
  if (parentId && laneKind === 'discovery') {
    return no(422, 'parent_invalid', 'a discovery option has no parent until it is committed', { field: 'parentId' })
  }
  if (parentId) {
    // The same rule the drop preview reads: the parent is an initiative, and an item is never its
    // own ancestor.
    const known = { items: [...state.items, { id, title: '', typeId, createdAt: 0 }], edges: state.edges, links: state.links, placements: state.placements, lanes: state.lanes }
    if (!canSetParent(id, parentId, known, state.issueTypes)) {
      return no(422, 'parent_invalid', 'a parent must be an initiative, and nothing can be its own ancestor', { field: 'parentId' })
    }
  }

  // A link is an address a browser may follow. A client that sends anything else hears so, rather
  // than having a chip nobody can press stored on the card.
  const external = body.externalUrl === undefined ? undefined : safeExternalUrl(typeof body.externalUrl === 'string' ? body.externalUrl : '')
  if (body.externalUrl !== undefined && !external) {
    return no(422, 'invalid', '`externalUrl` must be an http or https address', { field: 'externalUrl' })
  }

  // The board stopped counting points. A client that still sends `size` hears so, rather than
  // having a number it believes in quietly dropped on the floor.
  if ('size' in body) return no(422, 'invalid', '`size` is gone: this board counts issues, not points', { field: 'size' })
  if ('createdById' in body) {
    return no(422, 'invalid', '`createdById` is the caller, recorded by the server — it is not a field to send', { field: 'createdById' })
  }
  const targetStart = dayInput('targetStartDate', body.targetStartDate)
  if (!targetStart.ok) return targetStart
  const targetEnd = dayInput('targetEndDate', body.targetEndDate)
  if (!targetEnd.ok) return targetEnd
  const due = dayInput('dueDate', body.dueDate)
  if (!due.ok) return due
  if (targetWindowReversed(targetStart.value, targetEnd.value)) {
    return no(422, 'invalid', 'target start must be on or before target end', { field: 'targetStartDate' })
  }

  const now = Date.now()
  const draft: Item = {
    id,
    title: typeof body.title === 'string' ? body.title : '',
    typeId,
    createdAt: now,
    updatedAt: now,
    // Who made it is the caller, not a field in the body: the record of an act, written once.
    createdById: caller.user.id,
    ...(typeof body.description === 'string' ? { description: body.description } : {}),
    ...(typeof body.priority === 'string' ? { priority: body.priority as Item['priority'] } : {}),
    ...(Array.isArray(body.assignees) ? { assignees: body.assignees.filter((a): a is string => typeof a === 'string') } : {}),
    ...(Array.isArray(body.tagIds) ? { tagIds: body.tagIds.filter((t): t is string => typeof t === 'string') } : {}),
    ...(targetStart.value !== undefined ? { targetStartDate: targetStart.value } : {}),
    ...(targetEnd.value !== undefined ? { targetEndDate: targetEnd.value } : {}),
    ...(due.value !== undefined ? { dueDate: due.value } : {}),
    ...(external ? { externalUrl: external } : {}),
    ...(external && typeof body.externalLabel === 'string' && body.externalLabel.trim()
      ? { externalLabel: body.externalLabel.trim().slice(0, 300) }
      : {}),
    rev: 1,
    log: [{ id: newId(), at: now, kind: 'created', by: caller.user.id, ...(caller.tokenName ? { via: caller.tokenName } : {}) }],
  }
  // The shape check is the server's own parser, not a second one written here.
  const item = parseItem(draft)
  if (!item) return no(422, 'invalid', 'that is not an item this server can store')
  for (const assignee of item.assignees ?? []) {
    if (!state.users.some((u) => u.id === assignee)) {
      return no(422, 'invalid', '`assignees` must be people on this instance', { field: 'assignees', id: assignee })
    }
  }
  const tags = new Set(boardTags(board).map((t) => t.id))
  for (const tag of item.tagIds ?? []) {
    if (!tags.has(tag)) return no(422, 'invalid', '`tagIds` must be tags on this board', { field: 'tagIds', id: tag })
  }

  const placement: Placement = {
    id: newId('p'),
    boardId: board.id,
    itemId: item.id,
    laneId: lane.id,
    laneEnteredAt: now,
    rank: state.placements.filter((p) => p.laneId === lane.id).length,
  }

  const applied = await writeItemAndPlacements(caller.db, item, [placement], caller.workspaceId, {
    baseRev: (item.rev ?? 1) - 1,
    ...(key && fingerprint ? { key, fingerprint } : {}),
    audit: auditWrite(caller, 'item.create', item.id, { boardId: board.id, laneId: lane.id }),
    extra: boardActivityWrites(caller, 'card.created', item.id, [board.id]),
    ...(parentId ? { parentId } : {}),
  })
  if (!applied) {
    if (key) {
      const replay = await appliedItemOf(caller.db, key)
      if (replay) {
        if (replay.fingerprint !== fingerprint) {
          return no(409, 'idempotency_conflict', 'this idempotency key was used for a different request')
        }
        const existing = await readItem(caller.db, replay.itemId, caller.workspaceId)
        if (existing) return ok({ item: compactItem(existing), replayed: true })
      }
    }
    return no(409, 'conflict', 'an item with that id already exists')
  }

  await emitItemChange(
    caller.db,
    caller.workspaceId,
    undefined,
    item,
    { items: state.items, edges: state.edges, links: state.links, placements: state.placements, lanes: state.lanes },
    caller.user.id,
  )
  return ok({ item: compactItem(item, placement), ...(parentId ? { parentId } : {}) })
}

export interface ItemPatch {
  baseRev?: unknown
  title?: unknown
  description?: unknown
  typeId?: unknown
  size?: unknown
  priority?: unknown
  assignees?: unknown
  tagIds?: unknown
  targetStartDate?: unknown
  targetEndDate?: unknown
  dueDate?: unknown
  externalLabel?: unknown
  externalUrl?: unknown
  parentId?: unknown
  blocked?: unknown
  blockedReason?: unknown
}

export async function updateItem(caller: OpCaller, itemId: string, body: ItemPatch, key?: string) {
  const fingerprint = key ? await requestFingerprint('item.update', { itemId, body }) : undefined
  if (typeof body.baseRev !== 'number' || !Number.isInteger(body.baseRev) || body.baseRev < 0) {
    return no(422, 'invalid', '`baseRev` is required: read the item, then send the revision you read', { field: 'baseRev' })
  }
  // As on a create: `size` is not a field any more, and a client that sends one is told.
  if ('size' in body) return no(422, 'invalid', '`size` is gone: this board counts issues, not points', { field: 'size' })
  // And the creator records an act that has already happened; a later edit cannot restate it.
  if ('createdById' in body) {
    return no(422, 'invalid', '`createdById` records who made the item, and is not a field to change', { field: 'createdById' })
  }

  if (key) {
    const applied = await appliedItemOf(caller.db, key)
    if (applied) {
      if (applied.fingerprint !== fingerprint || applied.itemId !== itemId) {
        return no(409, 'idempotency_conflict', 'this idempotency key was used for a different request')
      }
      const existing = await readItem(caller.db, itemId, caller.workspaceId)
      if (existing) return ok({ item: compactItem(existing), replayed: true })
    }
  }

  const current = await readItem(caller.db, itemId, caller.workspaceId)
  if (!current) return no(404, 'not_found', 'no such item')
  const updateAccess = await canItemActor(actorFromCaller(caller), itemId, 'item.write')
  if (!updateAccess.visible) return no(404, 'not_found', 'no such item')
  if (!updateAccess.allowed) return no(403, 'role_forbidden', 'you cannot edit cards on this board')
  if (await itemOnArchivedBoard(caller.db, caller.workspaceId, itemId)) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { itemId })
  }

  // Checked before the revision, as the app's own write path does: "somebody has it open" is a
  // different answer from "it moved", and a held card is not the agent's to write whatever the
  // revision says.
  const held = await heldFromAgent(caller, itemId)
  if (held) return held

  if ((current.rev ?? 0) !== body.baseRev) {
    return no(409, 'stale', 'this item has moved past the revision the change was based on', { item: compactItem(current) })
  }

  const state = await readCallerWorkspace(caller)
  const changes: string[] = []
  const next: Item = { ...current }
  const now = Date.now()

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) return no(422, 'invalid', '`title` may not be empty', { field: 'title' })
    if (body.title !== current.title) changes.push('title')
    next.title = body.title
  }
  if (body.description !== undefined) {
    if (body.description !== null && typeof body.description !== 'string') {
      return no(422, 'invalid', '`description` must be a string or null', { field: 'description' })
    }
    next.description = typeof body.description === 'string' ? body.description : undefined
    changes.push('description')
  }
  if (body.typeId !== undefined) {
    if (typeof body.typeId !== 'string' || !state.issueTypes.some((t) => t.id === body.typeId)) {
      return no(422, 'invalid', '`typeId` must be an issue type on this instance', { field: 'typeId' })
    }
    // The rule the panel's select asks: an initiative is never retyped, a sub-task is not a card,
    // and nothing becomes an initiative.
    if (!canRetype(current, body.typeId, state.issueTypes)) {
      return no(422, 'invalid', 'the Initiative and Sub-task types are the system’s: an item is not retyped into or out of them', { field: 'typeId' })
    }
    next.typeId = body.typeId
    changes.push('type')
  }
  if (body.priority !== undefined) {
    const allowed = ['urgent', 'high', 'medium', 'low']
    if (body.priority !== null && (typeof body.priority !== 'string' || !allowed.includes(body.priority))) {
      return no(422, 'invalid', '`priority` must be urgent, high, medium, low, or null', { field: 'priority' })
    }
    next.priority = (body.priority ?? undefined) as Item['priority']
    changes.push('priority')
  }
  if (body.assignees !== undefined) {
    if (!Array.isArray(body.assignees)) return no(422, 'invalid', '`assignees` must be a list of people ids', { field: 'assignees' })
    for (const assignee of body.assignees) {
      if (typeof assignee !== 'string' || !state.users.some((u) => u.id === assignee)) {
        return no(422, 'invalid', '`assignees` must be people on this instance', { field: 'assignees', id: String(assignee) })
      }
    }
    next.assignees = body.assignees.length ? (body.assignees as string[]) : undefined
    changes.push('assignees')
  }
  if (body.tagIds !== undefined) {
    if (!Array.isArray(body.tagIds)) return no(422, 'invalid', '`tagIds` must be a list of tags', { field: 'tagIds' })
    const board = state.boards.find((b) => b.id === state.placements.find((p) => p.itemId === itemId)?.boardId)
    const tags = new Set(boardTags(board).map((t) => t.id))
    for (const tag of body.tagIds) {
      if (typeof tag !== 'string' || !tags.has(tag)) {
        return no(422, 'invalid', '`tagIds` must be tags on this item’s board', { field: 'tagIds', id: String(tag) })
      }
    }
    next.tagIds = body.tagIds.length ? (body.tagIds as string[]) : undefined
    changes.push('tags')
  }
  const date = (name: 'targetStartDate' | 'targetEndDate' | 'dueDate', label: string, value: unknown) => {
    const parsed = dayInput(name, value)
    if (!parsed.ok) return parsed
    changes.push(label)
    return parsed
  }
  if (body.targetStartDate !== undefined) {
    const parsed = date('targetStartDate', 'target start', body.targetStartDate)
    if (!parsed.ok) return parsed
    next.targetStartDate = parsed.value
  }
  if (body.targetEndDate !== undefined) {
    const parsed = date('targetEndDate', 'target end', body.targetEndDate)
    if (!parsed.ok) return parsed
    next.targetEndDate = parsed.value
  }
  if (body.dueDate !== undefined) {
    const parsed = date('dueDate', 'due date', body.dueDate)
    if (!parsed.ok) return parsed
    next.dueDate = parsed.value
  }
  if (
    (body.targetStartDate !== undefined || body.targetEndDate !== undefined) &&
    targetWindowReversed(next.targetStartDate, next.targetEndDate)
  ) {
    return no(422, 'invalid', 'target start must be on or before target end', { field: 'targetStartDate' })
  }
  // The link: an address, and a label that belongs to one. `null` (or an empty address) clears both,
  // because a label with nowhere to go is not a link a reader can press.
  if (body.externalUrl !== undefined) {
    if (body.externalUrl !== null && typeof body.externalUrl !== 'string') {
      return no(422, 'invalid', '`externalUrl` must be a web address or null', { field: 'externalUrl' })
    }
    const address = typeof body.externalUrl === 'string' ? safeExternalUrl(body.externalUrl) : undefined
    if (typeof body.externalUrl === 'string' && body.externalUrl.trim() !== '' && !address) {
      return no(422, 'invalid', '`externalUrl` must be an http or https address', { field: 'externalUrl' })
    }
    if (!address) {
      next.externalUrl = undefined
      next.externalLabel = undefined
      changes.push('external link')
    } else {
      next.externalUrl = address
      if (body.externalLabel !== undefined) {
        if (body.externalLabel !== null && typeof body.externalLabel !== 'string') {
          return no(422, 'invalid', '`externalLabel` must be a string or null', { field: 'externalLabel' })
        }
        next.externalLabel = typeof body.externalLabel === 'string' ? body.externalLabel.trim().slice(0, 300) || undefined : undefined
      }
      changes.push('external link')
    }
  } else if (body.externalLabel !== undefined) {
    if (!next.externalUrl) {
      return no(422, 'invalid', 'set `externalUrl` too: a label belongs to a link', { field: 'externalLabel' })
    }
    if (body.externalLabel !== null && typeof body.externalLabel !== 'string') {
      return no(422, 'invalid', '`externalLabel` must be a string or null', { field: 'externalLabel' })
    }
    next.externalLabel = typeof body.externalLabel === 'string' ? body.externalLabel.trim().slice(0, 300) || undefined : undefined
    changes.push('external link')
  }
  if (body.parentId !== undefined) {
    const parentId = body.parentId === null ? undefined : String(body.parentId)
    if (inDiscovery(itemId, state)) {
      return no(422, 'parent_invalid', 'a discovery option has no parent until it is committed', { field: 'parentId' })
    }
    // The domain decides, exactly as it does for a drop.
    if (parentId && !canSetParent(itemId, parentId, state, state.issueTypes)) {
      return no(422, 'parent_invalid', 'a parent must be an initiative, and nothing can be its own ancestor', { field: 'parentId' })
    }
    changes.push('parent')
  }

  // A block is its own act, not a field edit: it has its own event, its own history entry, and its
  // reason. `changes` stays the fields a person typed, so the log reads "blocked: waiting on legal"
  // rather than "edited: blocked".
  let blockedEntry: ItemLogEntry | undefined
  if (body.blocked !== undefined) {
    if (typeof body.blocked !== 'boolean') return no(422, 'invalid', '`blocked` must be true or false', { field: 'blocked' })
    if (body.blockedReason !== undefined && body.blockedReason !== null && typeof body.blockedReason !== 'string') {
      return no(422, 'invalid', '`blockedReason` must be a string or null', { field: 'blockedReason' })
    }
    const reason = typeof body.blockedReason === 'string' ? body.blockedReason.trim().slice(0, 300) : ''
    if (!body.blocked && reason) return no(422, 'invalid', 'unblocking takes no reason', { field: 'blockedReason' })
    next.blocked = body.blocked ? true : undefined
    next.blockedReason = body.blocked && reason ? reason : undefined
    blockedEntry = {
      id: newId(),
      at: now,
      kind: body.blocked ? 'blocked' : 'unblocked',
      by: caller.user.id,
      ...(reason ? { note: reason } : {}),
      ...(caller.tokenName ? { via: caller.tokenName } : {}),
    }
  } else if (body.blockedReason !== undefined) {
    return no(422, 'invalid', 'send `blocked` with a reason', { field: 'blockedReason' })
  }

  // The fields a person edited are one history entry; the block, when there is one, is another.
  const entries: ItemLogEntry[] = []
  if (changes.length) {
    entries.push({
      ...editedEntry({ id: newId, at: now, by: caller.user.id }, changes.join(', ')),
      ...(caller.tokenName ? { via: caller.tokenName } : {}),
    })
  }
  if (blockedEntry) entries.push(blockedEntry)

  const stored: Item = {
    ...next,
    ...(entries.length ? { log: [...(next.log ?? []), ...entries] } : {}),
    rev: body.baseRev + 1,
    updatedAt: now,
  }

  const activeBoards = state.placements.filter((placement) => placement.itemId === itemId).map((placement) => placement.boardId)
  const applied = await writeItemAndPlacements(caller.db, stored, [], caller.workspaceId, {
    baseRev: body.baseRev as number,
    ...(key && fingerprint ? { key, fingerprint } : {}),
    audit: auditWrite(caller, 'item.update', itemId, { fields: changes }),
    ...(entries.length > 0
      ? { extra: boardActivityWrites(caller, 'card.updated', itemId, activeBoards) }
      : {}),
    ...(body.parentId !== undefined ? { parentId: body.parentId === null ? null : String(body.parentId) } : {}),
  })
  if (!applied) {
    if (key) {
      const replay = await appliedItemOf(caller.db, key)
      if (replay) {
        if (replay.fingerprint !== fingerprint || replay.itemId !== itemId) {
          return no(409, 'idempotency_conflict', 'this idempotency key was used for a different request')
        }
        const existing = await readItem(caller.db, itemId, caller.workspaceId)
        if (existing) return ok({ item: compactItem(existing), replayed: true })
      }
    }
    const latest = await readItem(caller.db, itemId, caller.workspaceId)
    if (!latest) return no(404, 'not_found', 'no such item')
    return no(409, 'stale', 'this item has moved past the revision the change was based on', { item: compactItem(latest) })
  }

  await emitItemChange(
    caller.db,
    caller.workspaceId,
    current,
    stored,
    { items: state.items, edges: state.edges, links: state.links, placements: state.placements, lanes: state.lanes },
    caller.user.id,
  )
  return ok({ item: compactItem(stored) })
}

export interface DependencyInput {
  dependsOn?: unknown
  reason?: unknown
}

export async function linkItems(caller: OpCaller, itemId: string, body: DependencyInput) {
  const state = await readCallerWorkspace(caller)
  const dependent = state.items.find((item) => item.id === itemId)
  if (!dependent) return no(404, 'not_found', 'no such item')
  if (!(await canItemActor(actorFromCaller(caller), itemId, 'item.write')).allowed) {
    return no(403, 'role_forbidden', 'you cannot edit cards on this board')
  }
  const dependsOn = typeof body.dependsOn === 'string' ? body.dependsOn : ''
  const dependency = state.items.find((item) => item.id === dependsOn)
  if (!dependency) return no(422, 'invalid', '`dependsOn` must be an item on this instance', { field: 'dependsOn' })
  if (await anyItemOnArchivedBoard(caller.db, caller.workspaceId, [itemId, dependsOn])) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { itemId, dependsOn })
  }

  // Asking twice for one link is not a second link; a retry gets the same answer and writes nothing.
  if (state.links.some((link) => link.from === dependsOn && link.to === itemId)) {
    return ok({ itemId, dependsOn, linked: true, replayed: true })
  }
  if (inDiscovery(itemId, state) || inDiscovery(dependsOn, state)) {
    return no(
      422,
      'cannot_depend',
      'discovery options cannot have dependencies; commit the option to a delivery flow first',
      { itemId, dependsOn },
    )
  }
  if (!canDepend(itemId, dependsOn, state)) {
    return no(
      422,
      'cannot_depend',
      'a dependency runs across the decomposition: it may not link an item to its parent, its own descendant, or close a loop',
      { itemId, dependsOn },
    )
  }

  const held = await heldFromAgent(caller, itemId)
  if (held) return held

  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : ''
  const now = Date.now()
  const stored: Item = {
    ...dependent,
    log: [
      ...(dependent.log ?? []),
      {
        id: newId(),
        at: now,
        kind: 'linked',
        note: `waits on ${dependency.title}`,
        by: caller.user.id,
        ...(caller.tokenName ? { via: caller.tokenName } : {}),
      },
    ],
    rev: (dependent.rev ?? 0) + 1,
    updatedAt: now,
  }

  const applied = await writeItemAndPlacements(caller.db, stored, [], caller.workspaceId, {
    baseRev: dependent.rev ?? 0,
    audit: auditWrite(caller, 'item.link', itemId, { dependsOn }),
    extra: [
      {
        sql: 'INSERT INTO links (id, from_id, to_id, reason, workspace_id) VALUES (?1, ?2, ?3, ?4, ?5)',
        params: [newId('l'), dependsOn, itemId, reason || null, caller.workspaceId],
      },
      ...boardActivityWrites(
        caller,
        'card.updated',
        itemId,
        state.placements.filter((placement) => placement.itemId === itemId).map((placement) => placement.boardId),
      ),
    ],
  })
  if (!applied) {
    const latest = await readItem(caller.db, itemId, caller.workspaceId)
    return no(409, 'stale', 'this item has moved past the revision the change was based on', latest ? { item: compactItem(latest) } : undefined)
  }
  return ok({ itemId, dependsOn, linked: true, item: compactItem(stored) })
}

export async function unlinkItems(caller: OpCaller, itemId: string, dependsOn: string) {
  const state = await readCallerWorkspace(caller)
  const dependent = state.items.find((item) => item.id === itemId)
  if (!dependent) return no(404, 'not_found', 'no such item')
  if (!(await canItemActor(actorFromCaller(caller), itemId, 'item.write')).allowed) {
    return no(403, 'role_forbidden', 'you cannot edit cards on this board')
  }
  if (await anyItemOnArchivedBoard(caller.db, caller.workspaceId, [itemId, dependsOn])) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { itemId, dependsOn })
  }
  const link = state.links.find((entry) => entry.from === dependsOn && entry.to === itemId)
  if (!link) return no(404, 'not_linked', 'these items are not linked')

  const held = await heldFromAgent(caller, itemId)
  if (held) return held

  const waited = state.items.find((item) => item.id === dependsOn)?.title ?? 'something'
  const now = Date.now()
  const stored: Item = {
    ...dependent,
    log: [
      ...(dependent.log ?? []),
      {
        id: newId(),
        at: now,
        kind: 'unlinked',
        note: `no longer waits on ${waited}`,
        by: caller.user.id,
        ...(caller.tokenName ? { via: caller.tokenName } : {}),
      },
    ],
    rev: (dependent.rev ?? 0) + 1,
    updatedAt: now,
  }

  const applied = await writeItemAndPlacements(caller.db, stored, [], caller.workspaceId, {
    baseRev: dependent.rev ?? 0,
    audit: auditWrite(caller, 'item.unlink', itemId, { dependsOn }),
    extra: [
      { sql: 'DELETE FROM links WHERE id = ?1 AND workspace_id = ?2', params: [link.id, caller.workspaceId] },
      ...boardActivityWrites(
        caller,
        'card.updated',
        itemId,
        state.placements.filter((placement) => placement.itemId === itemId).map((placement) => placement.boardId),
      ),
    ],
  })
  if (!applied) {
    const latest = await readItem(caller.db, itemId, caller.workspaceId)
    return no(409, 'stale', 'this item has moved past the revision the change was based on', latest ? { item: compactItem(latest) } : undefined)
  }
  return ok({ itemId, dependsOn, linked: false, item: compactItem(stored) })
}

export interface PromoteInputBody {
  /** Optional: refuse if the card moved since the caller read it. */
  baseRev?: unknown
}

export async function promoteItem(caller: OpCaller, boardId: string, itemId: string, body: PromoteInputBody = {}, key?: string) {
  const fingerprint = key ? await requestFingerprint('item.promote', { boardId, itemId, body }) : undefined
  const state = await readCallerWorkspace(caller)
  const current = state.items.find((item) => item.id === itemId)
  if (!current) return no(404, 'not_found', 'no such item')
  if (!state.boards.some((board) => board.id === boardId)) return no(404, 'not_found', 'no such board')
  if (!(await canBoardActor(actorFromCaller(caller), boardId, 'item.write'))) {
    return no(403, 'role_forbidden', 'you cannot edit cards on this board')
  }
  if (await boardIsArchived(caller.db, caller.workspaceId, boardId) || await itemOnArchivedBoard(caller.db, caller.workspaceId, itemId)) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { boardId, itemId })
  }

  // A retry after a lost response is answered with what is stored, not applied twice. Asked before
  // the revision: the revision a retry carries is the one it was based on, which is stale exactly
  // because the first attempt landed.
  if (key) {
    const applied = await appliedItemOf(caller.db, key)
    if (applied) {
      if (applied.fingerprint !== fingerprint || applied.itemId !== itemId) {
        return no(409, 'idempotency_conflict', 'this idempotency key was used for a different request')
      }
      const existing = await readItem(caller.db, itemId, caller.workspaceId)
      if (existing) {
        return ok({
          item: compactItem(existing, state.placements.find((placement) => placement.itemId === itemId && placement.boardId === boardId)),
          replayed: true,
        })
      }
    }
  }

  // A conversion changes what the card is, so it is content: a person reading it keeps it. Asked
  // after the replay, so a retry is answered rather than refused for a lock it never met.
  const held = await heldFromAgent(caller, itemId)
  if (held) return held

  // A conversion is content and arrangement at once; a caller that read first may send a revision,
  // and a stale one is answered with the truth rather than applied over a newer card.
  if (typeof body.baseRev === 'number' && (current.rev ?? 0) !== body.baseRev) {
    return no(409, 'stale', 'this card has moved past the revision the conversion was based on', { item: compactItem(current) })
  }

  const placementBefore = state.placements.find((placement) => placement.itemId === itemId && placement.boardId === boardId)

  const now = Date.now()
  const outcome = promoteToInitiative(itemId, boardId, state, {
    at: now,
    by: caller.user.id,
    ...(caller.tokenName ? { via: caller.tokenName } : {}),
    id: () => newId(),
  })
  if (outcome.kind === 'refused') return no(422, 'invalid', outcome.message)

  const stored: Item = { ...outcome.item, rev: (current.rev ?? 0) + 1, updatedAt: now }
  const applied = await writeItemAndPlacements(caller.db, stored, [outcome.placement], caller.workspaceId, {
    baseRev: typeof body.baseRev === 'number' ? body.baseRev : (current.rev ?? 0),
    ...(key && fingerprint ? { key, fingerprint } : {}),
    audit: auditWrite(caller, 'item.promote', itemId, {
      from: placementBefore?.laneId,
      to: outcome.toLaneId,
    }),
    extra: boardActivityWrites(caller, 'card.updated', itemId, [boardId]),
  })
  if (!applied) {
    if (key) {
      const replay = await appliedItemOf(caller.db, key)
      if (replay) {
        if (replay.fingerprint !== fingerprint || replay.itemId !== itemId) {
          return no(409, 'idempotency_conflict', 'this idempotency key was used for a different request')
        }
        const existing = await readItem(caller.db, itemId, caller.workspaceId)
        if (existing) {
          return ok({
            item: compactItem(existing, state.placements.find((placement) => placement.itemId === itemId && placement.boardId === boardId)),
            replayed: true,
          })
        }
      }
    }
    const latest = await readItem(caller.db, itemId, caller.workspaceId)
    return no(
      409,
      'stale',
      'this card has moved past the revision the conversion was based on',
      latest ? { item: compactItem(latest) } : undefined,
    )
  }
  await emitItemChange(caller.db, caller.workspaceId, current, stored, state, caller.user.id)
  return ok({ item: compactItem(stored, outcome.placement) })
}

export interface MoveInputBody {
  laneId?: unknown
  index?: unknown
  reason?: unknown
  baseRev?: unknown
}

export async function moveItem(caller: OpCaller, boardId: string, itemId: string, body: MoveInputBody) {
  if (typeof body.laneId !== 'string') return no(422, 'invalid', '`laneId` is required', { field: 'laneId' })

  const state = await readCallerWorkspace(caller)
  const item = state.items.find((i) => i.id === itemId)
  if (!item) return no(404, 'not_found', 'no such item')
  if (!state.boards.some((b) => b.id === boardId)) return no(404, 'not_found', 'no such board')
  if (!(await canBoardActor(actorFromCaller(caller), boardId, 'item.move'))) {
    return no(403, 'role_forbidden', 'you cannot move cards on this board')
  }
  if (await boardIsArchived(caller.db, caller.workspaceId, boardId) || await itemOnArchivedBoard(caller.db, caller.workspaceId, itemId)) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { boardId, itemId })
  }

  // A move is arrangement, so it does not demand a revision — but a script that read first may send
  // one, and a stale one is answered rather than applied over a newer card.
  if (typeof body.baseRev === 'number' && (item.rev ?? 0) !== body.baseRev) {
    return no(409, 'stale', 'this item has moved past the revision the move was based on', { item: compactItem(item) })
  }

  const intent = {
    itemId,
    boardId,
    laneId: body.laneId,
    ...(typeof body.reason === 'string' ? { reason: body.reason } : {}),
    ...(typeof body.index === 'number' ? { index: body.index } : {}),
  }
  const context = { at: Date.now(), by: caller.user.id, id: () => newId() }
  const outcome = isInitiativeItem(item, state.issueTypes) ? moveInitiative(state, intent, context) : moveCard(state, intent, context)

  if (outcome.kind === 'refused') {
    const status = outcome.refusal.code === 'not_found' ? 404 : 422
    return no(
      status,
      outcome.refusal.code,
      outcome.refusal.message,
      'details' in outcome.refusal ? (outcome.refusal.details as Record<string, unknown>) : undefined,
    )
  }
  if (outcome.kind === 'held') {
    // `justify`: the move needs a reason. The refusal names the place and the limit, so a caller can
    // ask somebody or supply one.
    return no(422, 'reason_required', outcome.message, {
      laneId: outcome.laneId,
      laneName: outcome.laneName,
      limit: outcome.limit,
      ...(outcome.index === undefined ? {} : { index: outcome.index }),
    })
  }

  const changed = outcome.placements.filter((placement) => !state.placements.includes(placement))
  const moved = outcome.items.find((i) => i.id === itemId)!
  const applied = await writeItemAndPlacements(caller.db, moved, changed, caller.workspaceId, {
    baseRev: item.rev ?? 0,
    audit: auditWrite(caller, 'item.move', itemId, {
      boardId,
      laneId: intent.laneId,
      ...(outcome.justified ? { reason: intent.reason } : {}),
    }),
    extra: boardActivityWrites(caller, 'card.updated', itemId, [boardId]),
  })
  if (!applied) {
    const latest = await readItem(caller.db, itemId, caller.workspaceId)
    return no(409, 'stale', 'this item has moved past the revision the move was based on', latest ? { item: compactItem(latest) } : undefined)
  }

  await emitItemChange(
    caller.db,
    caller.workspaceId,
    item,
    moved,
    { items: state.items, edges: state.edges, links: state.links, placements: state.placements, lanes: state.lanes },
    caller.user.id,
  )
  return ok({
    item: compactItem(moved, outcome.placement),
    placement: { boardId, laneId: outcome.placement.laneId, rank: outcome.placement.rank ?? 0 },
    ...(outcome.justified ? { justified: true, reason: intent.reason } : {}),
    ...(outcome.positionOnly ? { positionOnly: true } : {}),
  })
}

export interface CommitInputBody {
  targetFlowId?: unknown
  reason?: unknown
  baseRev?: unknown
}

export async function commitItem(caller: OpCaller, boardId: string, itemId: string, body: CommitInputBody, key?: string) {
  const fingerprint = key ? await requestFingerprint('item.commit', { boardId, itemId, body }) : undefined
  const state = await readCallerWorkspace(caller)
  const current = state.items.find((item) => item.id === itemId)
  if (!current) return no(404, 'not_found', 'no such item')
  if (!state.boards.some((board) => board.id === boardId)) return no(404, 'not_found', 'no such board')
  if (!(await canBoardActor(actorFromCaller(caller), boardId, 'item.write'))) {
    return no(403, 'role_forbidden', 'you cannot edit cards on this board')
  }
  if (await boardIsArchived(caller.db, caller.workspaceId, boardId) || await itemOnArchivedBoard(caller.db, caller.workspaceId, itemId)) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { boardId, itemId })
  }
  if (key) {
    const applied = await appliedItemOf(caller.db, key)
    if (applied) {
      if (applied.fingerprint !== fingerprint || applied.itemId !== itemId) {
        return no(409, 'idempotency_conflict', 'this idempotency key was used for a different request')
      }
      const existing = await readItem(caller.db, itemId, caller.workspaceId)
      if (existing) {
        return ok({
          item: compactItem(existing, state.placements.find((placement) => placement.itemId === itemId && placement.boardId === boardId)),
          replayed: true,
        })
      }
    }
  }
  const held = await heldFromAgent(caller, itemId)
  if (held) return held
  if (typeof body.baseRev === 'number' && (current.rev ?? 0) !== body.baseRev) {
    return no(409, 'stale', 'this card has moved past the revision the commitment was based on', { item: compactItem(current) })
  }
  const placementBefore = state.placements.find((placement) => placement.itemId === itemId && placement.boardId === boardId)
  const now = Date.now()
  const outcome = commitOption(
    state,
    {
      itemId,
      boardId,
      ...(typeof body.targetFlowId === 'string' ? { targetFlowId: body.targetFlowId } : {}),
      ...(typeof body.reason === 'string' ? { reason: body.reason } : {}),
    },
    {
      at: now,
      by: caller.user.id,
      ...(caller.tokenName ? { via: caller.tokenName } : {}),
      id: () => newId(),
    },
  )
  if (outcome.kind === 'refused') {
    return no(
      outcome.refusal.code === 'not_found' ? 404 : 422,
      outcome.refusal.code,
      outcome.refusal.message,
      'details' in outcome.refusal ? (outcome.refusal.details as Record<string, unknown>) : undefined,
    )
  }
  if (outcome.kind === 'held') {
    return no(422, 'reason_required', outcome.message, {
      laneId: outcome.laneId,
      laneName: outcome.laneName,
      limit: outcome.limit,
    })
  }
  const stored: Item = { ...outcome.item, rev: (current.rev ?? 0) + 1, updatedAt: now }
  // Keep both lanes' ranks dense, exactly as the app's own commit action does.
  const replaced = state.placements.map((placement) =>
    placement.id === outcome.placement.id ? outcome.placement : placement,
  )
  const rankById = new Map<string, number>()
  for (const laneId of new Set([outcome.fromLaneId, outcome.toLaneId])) {
    placementsInOrder(
      replaced.filter((placement) => placement.laneId === laneId),
      laneId,
    ).forEach((placement, index) => rankById.set(placement.id, index))
  }
  const original = new Map(state.placements.map((placement) => [placement.id, placement]))
  const changedPlacements = replaced
    .map((placement) => (rankById.has(placement.id) ? { ...placement, rank: rankById.get(placement.id)! } : placement))
    .filter((placement) => {
      const before = original.get(placement.id)
      return (
        !before ||
        before.laneId !== placement.laneId ||
        before.laneEnteredAt !== placement.laneEnteredAt ||
        (before.rank ?? 0) !== (placement.rank ?? 0)
      )
    })
  const landed = changedPlacements.find((placement) => placement.id === outcome.placement.id) ?? outcome.placement
  const applied = await writeItemAndPlacements(caller.db, stored, changedPlacements, caller.workspaceId, {
    baseRev: typeof body.baseRev === 'number' ? body.baseRev : (current.rev ?? 0),
    ...(key && fingerprint ? { key, fingerprint } : {}),
    audit: auditWrite(caller, 'item.commit', itemId, {
      boardId,
      from: placementBefore?.laneId,
      to: outcome.toLaneId,
      flowId: outcome.targetFlow.id,
    }),
    extra: boardActivityWrites(caller, 'card.updated', itemId, [boardId]),
  })
  if (!applied) {
    const latest = await readItem(caller.db, itemId, caller.workspaceId)
    return no(409, 'stale', 'this card has moved past the revision the commitment was based on', latest ? { item: compactItem(latest) } : undefined)
  }
  await emitItemChange(
    caller.db,
    caller.workspaceId,
    current,
    stored,
    { items: state.items, edges: state.edges, links: state.links, placements: state.placements, lanes: state.lanes },
    caller.user.id,
  )
  return ok({
    item: compactItem(stored, landed),
    placement: { boardId, laneId: landed.laneId, flowId: outcome.targetFlow.id, rank: landed.rank ?? 0 },
    targetFlowId: outcome.targetFlow.id,
  })
}

export async function setParentItem(caller: OpCaller, itemId: string, parentId: string | null, baseRev?: unknown) {
  const current = await readItem(caller.db, itemId, caller.workspaceId)
  if (!current) return no(404, 'not_found', 'no such item')
  const parentAccess = await canItemActor(actorFromCaller(caller), itemId, 'item.write')
  if (!parentAccess.visible) return no(404, 'not_found', 'no such item')
  if (!parentAccess.allowed) return no(403, 'role_forbidden', 'you cannot edit cards on this board')
  if (await anyItemOnArchivedBoard(caller.db, caller.workspaceId, parentId ? [itemId, parentId] : [itemId])) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { itemId, parentId })
  }

  // A parent is a relationship, and relationships are the lock's business.
  const held = await heldFromAgent(caller, itemId)
  if (held) return held

  if (typeof baseRev === 'number' && (current.rev ?? 0) !== baseRev) {
    return no(409, 'stale', 'this item has moved past the revision the change was based on', { item: compactItem(current) })
  }

  const state = await readCallerWorkspace(caller)
  if (inDiscovery(itemId, state)) {
    return no(422, 'parent_invalid', 'a discovery option has no parent until it is committed', { field: 'parentId' })
  }
  if (parentId && !canSetParent(itemId, parentId, state, state.issueTypes)) {
    return no(422, 'parent_invalid', 'a parent must be an initiative, and nothing can be its own ancestor', { field: 'parentId' })
  }

  const now = Date.now()
  const parent = parentId ? state.items.find((i) => i.id === parentId) : undefined
  const stored: Item = {
    ...current,
    log: [
      ...(current.log ?? []),
      editedEntry(
        { id: newId, at: now, by: caller.user.id },
        parent ? `rolled up to ${parent.title}` : 'taken out of its parent',
      ),
    ],
    rev: (current.rev ?? 0) + 1,
    updatedAt: now,
  }

  const applied = await writeItemAndPlacements(caller.db, stored, [], caller.workspaceId, {
    baseRev: typeof baseRev === 'number' ? baseRev : (current.rev ?? 0),
    audit: auditWrite(caller, 'item.parent', itemId, { parentId: parentId ?? null }),
    extra: boardActivityWrites(
      caller,
      'card.updated',
      itemId,
      state.placements.filter((placement) => placement.itemId === itemId).map((placement) => placement.boardId),
    ),
    parentId: parentId ?? null,
  })
  if (!applied) {
    const latest = await readItem(caller.db, itemId, caller.workspaceId)
    return no(409, 'stale', 'this item has moved past the revision the change was based on', latest ? { item: compactItem(latest) } : undefined)
  }
  return ok({ item: compactItem(stored), parentId: parentId ?? null })
}

export async function mapInitiative(
  caller: OpCaller,
  objectiveId: string,
  itemId: string,
  mapped: boolean,
  /** The app's tab, when a session is making the change; any other tab's lease refuses it. */
  tab?: string,
) {
  const state = await readCallerWorkspace(caller)
  const objective = state.objectives.find((entry) => entry.id === objectiveId)
  if (!objective) return no(404, 'not_found', 'no such objective')
  const item = state.items.find((entry) => entry.id === itemId)
  if (!item) return no(404, 'not_found', 'no such item')
  if (!(await canItemActor(actorFromCaller(caller), itemId, 'item.attribute')).allowed) {
    return no(403, 'role_forbidden', 'you cannot change that card on this board')
  }
  if (await itemOnArchivedBoard(caller.db, caller.workspaceId, itemId)) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { itemId })
  }
  if (!canServeObjective(item, state, state.issueTypes)) {
    return no(422, 'not_an_outcome', 'only a top-level initiative can serve an objective — one that is not part of another', { itemId })
  }

  // Attribution is a relationship, and relationships are the lock's business. The objective's own
  // drawer is not open anywhere; the card's is, so the card is the one that answers.
  const held = await heldFromAgent(caller, itemId, tab)
  if (held) return held

  const previous = state.edges.find((edge) => edge.kind === 'attribution' && edge.to === itemId && edge.from !== objectiveId)
  const boardIds = await itemBoardIds(caller, itemId)
  const statements = [
    ...(mapped
      ? [
          // One objective per initiative: replacing the old attribution is the move.
          {
            sql: "DELETE FROM edges WHERE kind = 'attribution' AND to_id = ?1 AND workspace_id = ?2",
            params: [itemId, caller.workspaceId],
          },
          {
            sql: 'INSERT INTO edges (id, kind, from_id, to_id, workspace_id) VALUES (?1, ?2, ?3, ?4, ?5)',
            params: [newId('e'), 'attribution', objectiveId, itemId, caller.workspaceId],
          },
        ]
      : [
          {
            sql: "DELETE FROM edges WHERE kind = 'attribution' AND from_id = ?1 AND to_id = ?2 AND workspace_id = ?3",
            params: [objectiveId, itemId, caller.workspaceId],
          },
        ]),
    ...boardActivityWrites(caller, 'card.updated', itemId, boardIds),
  ]
  await caller.db.batch(statements)
  await emitObjectiveMapping(caller.db, caller.workspaceId, objectiveId, itemId, mapped, caller.user.id)
  return ok({
    objectiveId,
    itemId,
    mapped,
    ...(mapped && previous ? { previousObjectiveId: previous.from } : {}),
  })
}

