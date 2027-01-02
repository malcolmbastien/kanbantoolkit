/**
 * The workspace, over HTTP.
 *
 * A read, and only a read: it proves the schema and the shape before anything writes through it.
 * It answers a signed-in member of this instance and nobody else — not an anonymous request, and
 * not an account that exists without a membership.
 */

import { Hono, type Context } from 'hono'
import type { Runtime } from '../runtime'
import { mapInitiative, type OpCaller } from '../operations'
import type { Database } from '../db'
import { refusalFor, requireWorkspace, type WorkspaceCaller } from '../access'
import { covers } from '../../src/domain/scopes'
import type { Item, ItemLogEntry } from '../../src/domain/types'
import { canSetParent } from '../../src/domain/board'
import { inDiscovery } from '../../src/domain/derive'
import { WORKSPACE_ID } from '../auth/session'
import { itemBelongsElsewhere, readGraph, readItem, readItemsByIds, readUsers, readVocabularyRev, readWorkspace } from './read'
import { REQUIRED_SCHEMA, WORKSPACE_SCHEMA } from './schema'
import { schemaVersion } from '../migrate'
import { acquire, heldByOther, heldLocks, lockOf, release, renew } from './locks'
import { parseHistory, parseItem, parseWorkspace } from './validate'
import { isIsoDay, targetWindowReversed } from '../../src/domain/dates'
import { attributeOrdinaryWrite } from './provenance'
import { appliedItemOf, appendHistory, writeItemAndPlacements, writeWorkspace } from './write'
import { statement } from '../audit'
import { deleteWorkspace, ensurePersonRow, lastAdministratorRefusal, workspaceNameOf } from './account'
import { archivedDesignRefusal, designBoardChanges, findBandChange, readBoardBands, readDesign, readStructureRev, writeDesign } from './structure'
import { readItemLog, readMovements, readNotes } from './history'
import { actorFromCaller, boardRolesFor, canBoardActor, canItemActor, readCallerWorkspace, visibleItemIds } from '../board-access'
import { can } from '../../src/domain/roles'
import { boardBelongsElsewhere, boardExists, readBoardActivity, writeBoardActivityDetailed } from './activity'
import { writeVocabularyDocument } from './vocabulary'
import { ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, boardIsArchived, itemOnArchivedBoard } from './archived'
import { emitItemChange, graphWithItem } from '../events'
import { requestFingerprint } from '../fingerprint'

/** Which tab is asking. Two tabs of one person are two sessions, and the lease says so. */
function tabOf(c: { req: { header: (name: string) => string | undefined } }): string {
  const tab = c.req.header('x-kanbantoolkit-tab')
  return tab && tab.length <= 100 ? tab : 'tab'
}

/** The token's own name, written by the server beside the actor on what a script did. */
async function tokenVia(db: Database, tokenId: string | undefined): Promise<string | undefined> {
  if (!tokenId) return undefined
  return (await db.get<{ name: string }>('SELECT name FROM api_tokens WHERE id = ?1', [tokenId]))?.name
}

export function workspaceRoutes(runtime: Runtime) {
  const routes = new Hono<{ Bindings: object }>()

  const itemAccess = async (
    allowed: WorkspaceCaller,
    itemId: string,
    action: 'item.read' | 'item.write' | 'item.attribute' | 'item.move',
  ) => canItemActor(actorFromCaller(allowed), itemId, action)

  const boardRefusal = async (
    allowed: WorkspaceCaller,
    boardId: string,
    action: 'board.read' | 'board.design' | 'board.delete' | 'board.settings',
  ) => {
    if (await canBoardActor(actorFromCaller(allowed), boardId, action)) return undefined
    return action === 'board.read' ? { status: 404 as const, error: 'no such board' } : { status: 403 as const, error: 'you may not perform that action on this board' }
  }

  routes.get('/', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed

    // The one read that would otherwise hand back a shape nobody migrated for.
    if ((await schemaVersion(allowed.db)) < REQUIRED_SCHEMA) {
      return c.json({ error: 'this instance has not finished migrating' }, 503)
    }
    // A member's first read ensures their roster row; an unchanged later read writes nothing.
    await ensurePersonRow(allowed.db, allowed.workspaceId, allowed.user)

    // The document carries cards, not what happened to them: the drawer and the flow view ask for
    // history where they read it, so opening a board does not cost every move ever recorded.
    const workspace = await readCallerWorkspace(allowed, { history: false })
    // Whose workspace this is, answered by the session rather than by a pointer the browser keeps;
    // and which shape it is, so a client that cannot read it can say so instead of half-rendering.
    // The design's revision travels with it: the next write has to say which design it began from.
    const structureRev = await readStructureRev(allowed.db, allowed.workspaceId)
    // Two documents, two revisions: the design is where things sit, the vocabulary is what they are.
    const vocabularyRev = await readVocabularyRev(allowed.db, allowed.workspaceId)
    return c.json({ ...workspace, schema: WORKSPACE_SCHEMA, meUserId: allowed.user.id, structureRev, vocabularyRev })
  })

  /**
   * End this workspace — and only this one.
   *
   * The workspace is the tenant: its administrator may close it, its members may not (`workspace.delete`
   * is in the matrix), and nothing here can reach another workspace, another person's account, or the
   * instance. The people stay users of the service with no workspace to open, which is exactly what
   * the interface has to be able to say.
   */
  routes.delete('/', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'workspace.delete')
    if (allowed instanceof Response) return allowed

    const body = (await c.req.json().catch(() => null)) as { confirm?: unknown } | null
    const name = await workspaceNameOf(allowed.db, allowed.workspaceId)
    const typed = typeof body?.confirm === 'string' ? body.confirm.trim() : ''
    // Checked here as well as in the interface: a confirmation only the client enforces is a
    // suggestion, and the interface is not the only way to call a route.
    if (typed.toLowerCase() !== name.toLowerCase()) {
      return c.json({ error: 'type the workspace’s name to confirm' }, 400)
    }

    // The accounts go with the workspace, so this has one refusal of its own: the deployment must
    // keep somebody who can administer it.
    const refusal = await lastAdministratorRefusal(allowed.db, allowed.workspaceId)
    if (refusal) return c.json({ error: refusal }, 409)

    await deleteWorkspace(
      allowed.db,
      allowed.workspaceId,
      statement({
        actorId: allowed.user.id,
        action: 'workspace.delete',
        targetType: 'workspace',
        targetId: allowed.workspaceId,
        // The name of the workspace, and of the person ending it: their account is deleted in the
        // same transaction, so `actor_id` will be nulled and this is what keeps the sentence whole.
        data: { name, by: allowed.user.name },
      }),
      runtime.blobs,
    )

    return c.body(null, 204)
  })

  /**
   * Take a workspace from the browser that has been working in one.
   *
   * One transaction, replacing rather than merging: R3 says the account's workspace shall be the one
   * the person was working in, not two half-workspaces beside each other. The import is the only
   * place a whole workspace arrives at once, and it is deliberately not offered to a workspace that
   * already has a board — `GET /api/workspace` is how the client decides, and this refuses the same
   * case rather than trusting it.
   */
  routes.post('/import', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'workspace.import')
    if (allowed instanceof Response) return allowed

    const existing = await readWorkspace(allowed.db, allowed.workspaceId)
    if (existing.boards.length) return c.json({ error: 'this workspace already has boards' }, 409)

    const workspace = parseWorkspace(await c.req.json().catch(() => null))
    if (!workspace) return c.json({ error: 'not a workspace' }, 400)

    await writeWorkspace(
      allowed.db,
      workspace,
      allowed.workspaceId,
      statement({
        actorId: allowed.user.id,
        action: 'workspace.import',
        targetType: 'workspace',
        data: { boards: workspace.boards.length, items: workspace.items.length },
      }),
    )
    await ensurePersonRow(allowed.db, allowed.workspaceId, allowed.user)
    return c.json({
      imported: { boards: workspace.boards.length, items: workspace.items.length },
      structureRev: await readStructureRev(allowed.db, allowed.workspaceId),
      // An import replaces the words, so their revision starts again where an empty workspace's
      // does: the copy's browser knows which one its first vocabulary write is based on.
      vocabularyRev: await readVocabularyRev(allowed.db, allowed.workspaceId),
    })
  })

  /**
   * Write the board design — boards, lanes and where every card sits — as one document.
   *
   * The tree is why this is a route of its own rather than three: a placement is a position in a
   * lane, and a lane is a column of a board, so a half-written design is a board nobody can read.
   * The sender says which revision it began from; a design that has moved past it is refused with
   * the revision that is there, which is the same answer the item write gives to a stale card.
   *
   * `board.design` is the door: designing a board is an editor's work, and a Viewer is refused here
   * as they are refused the Edit button.
   */
  routes.put('/structure', async (c) => {
    // `board.create` is the account-level write gate; per-board design/delete rights are checked
    // below against each changed board's role.
    const allowed = await requireWorkspace(c, runtime, 'board.create')
    if (allowed instanceof Response) return allowed

    const body = (await c.req.json().catch(() => null)) as { rev?: unknown; design?: unknown } | null
    const rev = body?.rev
    if (typeof rev !== 'number' || !Number.isInteger(rev) || rev < 0) {
      return c.json({ error: 'the revision the design was based on is required' }, 400)
    }

    const design = readDesign(body?.design)
    if (!design) return c.json({ error: 'not a board design' }, 400)

    const current = await readStructureRev(allowed.db, allowed.workspaceId)
    if (rev !== current) {
      return c.json({ error: 'this board has been designed since you read it', rev: current }, 409)
    }

    const actor = actorFromCaller(allowed)
    const before = await readWorkspace(allowed.db, allowed.workspaceId, { history: false })
    const roles = await boardRolesFor(allowed.db, allowed.workspaceId, allowed.user.id, allowed.workspaceRole)
    // A private board this caller cannot see is not part of their design document. Preserve it whole
    // rather than treating its absence as a deletion: the caller is editing the boards they can see.
    const hidden = new Set(before.boards.filter((board) => !roles.has(board.id)).map((board) => board.id))
    const incomingIds = new Set(design.boards.map((board) => board.id))
    const preserve = [...hidden].filter((id) => !incomingIds.has(id))
    const designToWrite = preserve.length
      ? {
          boards: [...design.boards, ...before.boards.filter((board) => preserve.includes(board.id))],
          flows: [...design.flows, ...before.flows.filter((flow) => preserve.includes(flow.boardId))],
          lanes: [...design.lanes, ...before.lanes.filter((lane) => preserve.includes(lane.boardId))],
          placements: [
            ...design.placements,
            ...before.placements.filter((placement) => preserve.includes(placement.boardId)),
          ],
        }
      : design

    // The band is chosen when a board is made and is not a design change. A write that tries to
    // move an existing board between types is refused whole, before anything is written, with a
    // stable code so the client can say what happened rather than retry the same design.
    const bandChange = findBandChange(designToWrite.boards, await readBoardBands(allowed.db, allowed.workspaceId))
    if (bandChange) {
      return c.json(
        {
          error: "a board's type is fixed when it is created",
          code: 'band_fixed',
          ...bandChange,
        },
        409,
      )
    }

    const archivedChange = await archivedDesignRefusal(allowed.db, allowed.workspaceId, designToWrite)
    if (archivedChange) {
      return c.json(
        { error: archivedChange.message, code: archivedChange.code, boardId: archivedChange.boardId },
        409,
      )
    }

    const changes = designBoardChanges(before, designToWrite)
    if (changes.added.size > 0 && !can(allowed.workspaceRole, 'board.create')) {
      return c.json({ error: `a ${allowed.workspaceRole} may not create boards` }, 403)
    }
    for (const boardId of changes.removed) {
      if (!(await canBoardActor(actor, boardId, 'board.delete'))) {
        return c.json({ error: 'a board manager may not delete a board', boardId }, 403)
      }
    }
    for (const boardId of changes.changed) {
      if (!(await canBoardActor(actor, boardId, 'board.design'))) {
        return c.json({ error: 'this role may not design that board', boardId }, 403)
      }
    }

    const written = await writeDesign(allowed.db, allowed.workspaceId, designToWrite, current)
    if (!written) {
      return c.json({ error: 'this board has been designed since you read it', rev: await readStructureRev(allowed.db, allowed.workspaceId) }, 409)
    }
    // A Board Creator owns the boards they make: the new board gets them as its board Administrator.
    if (allowed.workspaceRole !== 'admin') {
      for (const boardId of changes.added) {
        await allowed.db.run(
          `INSERT OR REPLACE INTO board_members (workspace_id, board_id, user_id, role, created_by)
           VALUES (?1, ?2, ?3, 'admin', ?3)`,
          [allowed.workspaceId, boardId, allowed.user.id],
        )
      }
    }
    const refreshedRoles = await boardRolesFor(allowed.db, allowed.workspaceId, allowed.user.id, allowed.workspaceRole)
    return c.json({
      rev: current + 1,
      boards: written.boards.length,
      lanes: written.lanes.length,
      placements: written.placed,
      // Placements whose card the server has not met yet: they arrive behind their item, and the
      // client sends the design again once its queue has drained.
      skipped: written.skipped,
      boardRoles: Object.fromEntries(refreshedRoles),
    })
  })

  /**
   * Write the workspace's words — its types, templates, objectives and key results — as one document.
   *
   * Beside the design write, and deliberately not inside it: a board's layout and the workspace's
   * vocabulary are different documents with different editors, so a shared revision would refuse
   * one for the other's change. The rules are the design's: the whole document, the revision it
   * began from, 409 with the revision that is there, and a write that lands whole or not at all.
   *
   * Permission is per list, because the roles differ: an editor may write objectives and may not
   * touch templates, so a document is checked list by list against what it actually changed. A list
   * the caller may not edit is refused with its name rather than dropped — the app must never
   * answer "saved" to a change it did not make.
   */
  routes.put('/vocabulary', async (c) => {
    // Any member may read the vocabulary, so this door is membership; what a person may *change* is
    // decided per list below, against the role.
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed
    if ((await schemaVersion(allowed.db)) < REQUIRED_SCHEMA) {
      return c.json({ error: 'this instance has not finished migrating' }, 503)
    }

    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null
    const result = await writeVocabularyDocument({
      db: allowed.db,
      workspaceId: allowed.workspaceId,
      role: allowed.workspaceRole,
      userId: allowed.user.id,
      scopes: allowed.scopes,
      body,
    })
    if (!result.ok) {
      return c.json(
        { error: result.failure.message, ...result.failure.details },
        result.failure.status,
      )
    }
    return c.json(result.value)
  })

  /**
   * Take a card's pen. One statement settles the race; whoever loses is told who won.
   */
  routes.post('/items/:id/lock', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'item.write')
    if (allowed instanceof Response) return allowed

    // A lease is a lock on an id, not on a row: the pen is taken when the drawer opens, which
    // happens before the first change ever reaches the server. Requiring the card to exist would
    // mean a card could not be edited for the first time by anybody.
    const id = c.req.param('id')
    // An id that belongs to another workspace is not a card waiting for its first edit: it is
    // somebody else's, and taking a pen on it would be a write into a workspace this request is
    // not about.
    if (await itemBelongsElsewhere(allowed.db, id, allowed.workspaceId)) return c.json({ error: 'no such item' }, 404)
    const access = await itemAccess(allowed, id, 'item.write')
    if (!access.visible) return c.json({ error: 'no such item' }, 404)
    if (!access.allowed) return c.json({ error: 'you cannot edit cards on this board' }, 403)
    const sessionId = tabOf(c)
    const lock = await acquire(allowed.db, id, { userId: allowed.user.id, sessionId, name: allowed.user.name })
    if (lock.sessionId !== sessionId) return c.json({ error: 'someone else holds this card', holder: lock }, 423)
    // A lease is state the feed carries, and a client on the socket reads the feed only when it is
    // nudged. Opening a card rings the bell, so the card's mark does not wait for the next edit.
    // The number is the doorbell, not a position: the client reads its own cursor.
    await runtime.live?.publish(c.env, WORKSPACE_ID, 0)
    return c.json({ lock })
  })

  /** Keep it while somebody is there. Renewal never creates a lease. */
  routes.post('/items/:id/heartbeat', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'item.write')
    if (allowed instanceof Response) return allowed

    const id = c.req.param('id')
    if (await itemBelongsElsewhere(allowed.db, id, allowed.workspaceId)) return c.json({ error: 'no such item' }, 404)
    const access = await itemAccess(allowed, id, 'item.write')
    if (!access.visible) return c.json({ error: 'no such item' }, 404)
    if (!access.allowed) return c.json({ error: 'you cannot edit cards on this board' }, 403)
    const lock = await renew(allowed.db, id, tabOf(c))
    if (lock) return c.json({ lock })

    // Lapsed, or taken over: either way this session no longer holds it, and saying so is the point.
    return c.json({ error: 'this lease has lapsed', holder: (await lockOf(allowed.db, id)) ?? null }, 409)
  })

  /** Let go. Idempotent, because the tab that closes may already have lost it. */
  routes.delete('/items/:id/lock', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'item.write')
    if (allowed instanceof Response) return allowed

    await release(allowed.db, c.req.param('id'), tabOf(c))
    // The other half of the bell: a card handed back is a card the board may unlock at once.
    await runtime.live?.publish(c.env, WORKSPACE_ID, 0)
    return c.body(null, 204)
  })

  /**
   * One card's history, a page at a time.
   *
   * The workspace document carries cards, not what happened to them. The drawer asks for the first
   * page when it opens the Activity tab and follows `nextCursor` for the rest; `total` lets it say
   * how much there is before every page has arrived. A card from another workspace is a 404, not an
   * empty log.
   */
  routes.get('/items/:id/log', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed
    const access = await itemAccess(allowed, c.req.param('id'), 'item.read')
    if (!access.visible) return c.json({ error: 'no such item' }, 404)

    const page = await readItemLog(allowed.db, c.req.param('id'), allowed.workspaceId, {
      cursor: c.req.query('cursor'),
      limit: c.req.query('limit'),
    })
    if (!page) return c.json({ error: 'no such item' }, 404)
    return c.json(page)
  })

  /**
   * One board's activity stream.
   *
   * The stream is separate from a card's log: it is board-scoped, paginated, and a deleted card
   * leaves only an anonymous event. Reading it is `board.read`.
   */
  routes.get('/boards/:id/activity', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed
    const boardId = c.req.param('id')
    if (!(await boardExists(allowed.db, boardId, allowed.workspaceId))) return c.json({ error: 'no such board' }, 404)
    const refused = await boardRefusal(allowed, boardId, 'board.read')
    if (refused) return c.json({ error: refused.error }, refused.status)
    return c.json(
      await readBoardActivity(allowed.db, boardId, allowed.workspaceId, {
        cursor: c.req.query('cursor'),
        limit: c.req.query('limit'),
      }),
    )
  })

  /**
   * Record one activity event at the change's own seam.
   *
   * A card event needs `item.write`; a design event needs `board.design`. The actor is the session,
   * never the client. A deletion may name its card only in `redactItemId`, which is used to clear
   * earlier references and is not stored.
   */
  routes.post('/boards/:id/activity', async (c) => {
    const body = (await c.req.json().catch(() => null)) as { event?: unknown; redactItemId?: unknown } | null
    const kind = body?.event && typeof body.event === 'object' && !Array.isArray(body.event)
      ? (body.event as Record<string, unknown>).kind
      : undefined
    if (typeof kind !== 'string') return c.json({ error: 'an activity event is required' }, 400)
    const action = kind === 'board.updated' ? 'board.design' : kind === 'card.deleted' ? 'item.delete' : 'item.write'
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed
    const boardId = c.req.param('id')
    if (!(await boardExists(allowed.db, boardId, allowed.workspaceId))) return c.json({ error: 'no such board' }, 404)
    if (allowed.scopes && !covers(allowed.scopes, action)) {
      return c.json({ error: `this credential may not ${action}` }, 403)
    }
    const actor = actorFromCaller(allowed)
    if (!(await canBoardActor(actor, boardId, 'board.read'))) return c.json({ error: 'no such board' }, 404)
    if (!(await canBoardActor(actor, boardId, action))) {
      return c.json({ error: 'you may not perform that action on this board' }, 403)
    }
    if (await boardIsArchived(allowed.db, allowed.workspaceId, boardId)) {
      return c.json({ error: ARCHIVED_BOARD_MESSAGE, code: ARCHIVED_BOARD_CODE }, 409)
    }
    // A token's name is how the stream says "via CI bot": the actor is still the person the token
    // acts for, and the credential is the thing that made the change.
    const via = await tokenVia(allowed.db, allowed.tokenId)
    const written = await writeBoardActivityDetailed(allowed.db, allowed.workspaceId, boardId, body ?? {}, allowed.user.id, via)
    if (written.ok) return c.json({ event: written.event })
    if (written.reason === 'conflict') return c.json({ error: 'an activity event with that id already exists' }, 409)
    if (written.reason === 'not_found') return c.json({ error: 'no such item on this board' }, 404)
    return c.json({ error: 'not an activity event' }, 400)
  })

  /**
   * Append to one card's history, without taking a revision.
   *
   * The log entry a move leaves is a fact about the card, but the move itself is arrangement: it
   * changes the placement, not the card's version. A revision that changed on every drag would make
   * a card somebody is editing impossible to rearrange. This is the door for exactly that — the
   * entries are written as they are, ids making a retry a no-op, and the revision stays where it is.
   */
  routes.post('/items/:id/log', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'item.write')
    if (allowed instanceof Response) return allowed

    const id = c.req.param('id')
    // "No such item here" and "such an item, in another workspace" are different answers.
    const before = await readItem(allowed.db, id, allowed.workspaceId)
    if (!before) {
      return c.json({ error: 'no such item' }, 404)
    }
    const access = await itemAccess(allowed, id, 'item.write')
    if (!access.visible) return c.json({ error: 'no such item' }, 404)
    if (!access.allowed) return c.json({ error: 'you cannot move cards on this board' }, 403)
    if (await itemOnArchivedBoard(allowed.db, allowed.workspaceId, id)) {
      return c.json({ error: ARCHIVED_BOARD_MESSAGE, code: ARCHIVED_BOARD_CODE }, 409)
    }
    const body = (await c.req.json().catch(() => null)) as { entries?: unknown } | null
    const parsed = parseHistory(body?.entries)
    if (!parsed) return c.json({ error: '`entries` must be history entries' }, 400)
    // This door exists for arrangement: a move appends its entry without taking a revision. Other
    // event kinds belong to the operation that actually performs them, not to a client payload.
    if (parsed.some((entry) => entry.kind !== 'moved')) {
      return c.json({ error: 'only a move may append history here' }, 422)
    }
    const ids = new Set<string>()
    for (const entry of parsed) {
      if (ids.has(entry.id)) return c.json({ error: 'history entry ids must be unique' }, 422)
      ids.add(entry.id)
      if (entry.boardId && (await boardBelongsElsewhere(allowed.db, entry.boardId, allowed.workspaceId))) {
        return c.json({ error: 'no such board' }, 404)
      }
    }
    const via = await tokenVia(allowed.db, allowed.tokenId)
    const entries = parsed.map((entry) => {
      const written = { ...entry, by: allowed.user.id }
      if (via) written.via = via
      else delete written.via
      delete written.mentions
      return written
    })

    await appendHistory(allowed.db, id, entries, allowed.workspaceId)

    // A move is arrangement, so it appends history rather than rewriting the card — but it is still
    // a change somebody watches. The post-write reading emits `item.moved`/`item.noted` for the
    // entries that actually arrived (an append is idempotent, so a replay emits nothing).
    const after = await readItem(allowed.db, id, allowed.workspaceId)
    if (after) await emitItemChange(allowed.db, allowed.workspaceId, before, after, undefined, allowed.user.id)
    return c.json({ appended: entries.length })
  })

  /**
   * The moves of one board's cards, or of every card in the workspace, for flow and planning.
   *
   * Only `moved` entries, only the stages they landed in: the chart is rebuilt from stages, and
   * the time window it draws is the view's own choice. A board scopes the reading to the cards
   * placed on it; omitting `boardId` reads every move in the workspace, because initiative
   * planning follows leaves wherever they live. An unknown board is a 404 rather than an empty
   * chart, because "no moves recorded" and "no such board" are different readings.
   */
  routes.get('/movements', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed

    const boardId = c.req.query('boardId')
    if (boardId !== undefined) {
      const board = await allowed.db.get<{ id: string }>(
        'SELECT id FROM boards WHERE id = ?1 AND workspace_id = ?2',
        [boardId, allowed.workspaceId],
      )
      if (!board) return c.json({ error: 'no such board' }, 404)
      const refused = await boardRefusal(allowed, boardId, 'board.read')
      if (refused) return c.json({ error: refused.error }, refused.status)
    }

    const answer = await readMovements(allowed.db, boardId, allowed.workspaceId, {
      since: c.req.query('since'),
      limit: c.req.query('limit'),
    })
    if (boardId === undefined) {
      const actor = actorFromCaller(allowed)
      const visibleItems = await visibleItemIds(actor)
      const moves = answer.moves.filter((entry) => visibleItems.has(entry.itemId))
      const blocked = answer.blocked.filter((entry) => visibleItems.has(entry.itemId))
      return c.json({ ...answer, moves, blocked })
    }
    return c.json(answer)
  })

  /**
   * The notes a search or a mention reading needs, without the history around them.
   *
   * `q` is a case-insensitive substring of the note; `mention=me` asks for the notes that name the
   * caller. Both are bounded, newest first, and both are scoped by the workspace.
   */
  routes.get('/notes', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed

    const boardId = c.req.query('boardId')
    if (boardId) {
      const refused = await boardRefusal(allowed, boardId, 'board.read')
      if (refused) return c.json({ error: refused.error }, refused.status)
    }
    const notes = await readNotes(allowed.db, allowed.workspaceId, {
      q: c.req.query('q'),
      mentionOf: c.req.query('mention') === 'me' ? allowed.user.id : undefined,
      boardId,
      limit: c.req.query('limit'),
    })
    const visible = await visibleItemIds(actorFromCaller(allowed))
    return c.json({ notes: notes.filter((note) => visible.has(note.itemId)) })
  })

  /**
   * What has changed since a cursor, as cards.
   *
   * One page at a time, so a client that has been away catches up over a few calls rather than in
   * one statement with two hundred values in it. The cursor is the change id, which is monotonic:
   * a client that has read up to 40 asks for everything after 40 and cannot be served something it
   * has already seen.
   */
  routes.get('/changes', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed
    // The poll is a read: reconcile a missing roster row once, and never write it on later ticks.
    await ensurePersonRow(allowed.db, allowed.workspaceId, allowed.user)

    const asked = Number(c.req.query('since') ?? '0')
    const since = Number.isInteger(asked) && asked > 0 ? asked : 0

    const actor = actorFromCaller(allowed)
    const visible = await visibleItemIds(actor)
    // The leases ride the same poll as the changes: one request, one cursor, one picture of what is
    // going on in this workspace. A lease on a hidden board is not part of that picture.
    const locks = (await heldLocks(allowed.db)).filter((lock) => visible.has(lock.itemId))

    // A cursor older than what survives retention is answered explicitly: the client must reload
    // the workspace, because the changes between its cursor and the oldest row are gone.
    const oldest = await allowed.db.get<{ id: number | null }>(
      'SELECT MIN(id) AS id FROM changes WHERE workspace_id = ?1',
      [allowed.workspaceId],
    )
    if (since > 0 && oldest?.id !== null && oldest?.id !== undefined && since < oldest.id) {
      return c.json({ expired: true, changes: [], cursor: 0, locks })
    }

    const rows = (
      await allowed.db.all<{ id: number; item_id: string; rev: number }>(
        // scoped by workspace_id: the change names its own workspace, so the feed is one indexed read.
        `SELECT id, item_id, rev FROM changes
          WHERE workspace_id = ?1 AND id > ?2
          ORDER BY id LIMIT 50`,
        [allowed.workspaceId, since],
      )
    ).filter((row) => visible.has(row.item_id))
    if (!rows.length) return c.json({ changes: [], cursor: since, locks })

    // A card written twice in one page is one card that changed, at its latest revision. The feed
    // says *what* changed, not every step it took to get there — a client catching up wants the
    // state, and a client that is live already has the steps.
    const latest = new Map<string, { id: number; item_id: string; rev: number }>()
    for (const row of rows) latest.set(row.item_id, row)
    const picked = [...latest.values()].sort((left, right) => left.id - right.id)

    // A change names the card that moved, not its whole history; the client keeps what it has
    // read and asks for the rest where it is shown.
    const items = new Map(
      (await readItemsByIds(allowed.db, picked.map((row) => row.item_id), allowed.workspaceId, { history: false })).map(
        (item) => [item.id, item],
      ),
    )

    return c.json({
      changes: picked.map((row) => ({ id: row.id, rev: row.rev, item: items.get(row.item_id) ?? null })),
      cursor: rows[rows.length - 1].id,
      locks,
    })
  })

  /**
   * One item, with the revision it was based on.
   *
   * The server owns the revision: it is handed the one the change was based on, checks that it is
   * still the stored one, and keeps that plus one. A change based on a revision the workspace has
   * moved past is refused with the version that is there now — never applied, and never dropped
   * without saying so (409). The client keeps whatever this answers with, which is why it is never
   * asked to merge by hand.
   */
  routes.patch('/items/:id', async (c) => {
    // The door is `item.comment` — the least a change to a card can need — and the change itself
    // decides whether that is enough: a Viewer may append a note and nothing else (below).
    const allowed = await requireWorkspace(c, runtime, 'item.comment')
    if (allowed instanceof Response) return allowed

    const id = c.req.param('id')
    const body = (await c.req.json().catch(() => null)) as {
      item?: unknown
      baseRev?: unknown
      key?: unknown
      parentId?: unknown
    } | null

    const item = parseItem(body?.item)
    if (!item || item.id !== id) return c.json({ error: 'not an item this endpoint can write' }, 400)

    const baseRev = body?.baseRev
    if (typeof baseRev !== 'number' || !Number.isInteger(baseRev) || baseRev < 0) {
      return c.json({ error: 'the revision it was based on is required' }, 400)
    }

    // A retry after a lost response carries the key of the change it is retrying. Answering with
    // what is stored — rather than applying it again — is what makes a queue safe to flush twice,
    // but only when the payload is the same change; a reused key with another body is refused.
    const key = typeof body?.key === 'string' && body.key ? body.key.slice(0, 100) : undefined
    const fingerprint = key
      ? await requestFingerprint('workspace.item.write', {
          baseRev,
          item: body?.item,
          parentId: body?.parentId,
        })
      : undefined
    if (key) {
      const applied = await appliedItemOf(allowed.db, key)
      if (applied) {
        if (applied.fingerprint !== fingerprint) {
          return c.json({ error: 'this idempotency key was used for a different request' }, 409)
        }
        return c.json({ item: (await readItem(allowed.db, id, allowed.workspaceId)) ?? null, applied: true })
      }
    }

    // A conflict is a disagreement about a version, so it only exists when there is one: an item the
    // server has never seen is a creation, whatever revision the browser believes it based it on.
    // That is what lets a workspace that lived only in a browser arrive one card at a time.
    const current = await readItem(allowed.db, id, allowed.workspaceId)
    // "No such item here" and "such an item, in another workspace" are different answers, and only
    // the first is a creation. The second is a refusal that says nothing about where it lives.
    if (!current && (await itemBelongsElsewhere(allowed.db, id, allowed.workspaceId))) {
      return c.json({ error: 'no such item' }, 404)
    }
    const access = await itemAccess(allowed, id, 'item.write')
    if (!access.visible) return c.json({ error: 'no such item' }, 404)
    if (current && !access.allowed) return c.json({ error: 'you cannot edit cards on this board' }, 403)
    // Content is the lease's business; arrangement is not, and never comes through here.
    const held = await heldByOther(allowed.db, id, tabOf(c))
    if (held) return c.json({ error: 'someone else has this card open', holder: held }, 423)
    if (await itemOnArchivedBoard(allowed.db, allowed.workspaceId, id)) {
      return c.json({ error: ARCHIVED_BOARD_MESSAGE, code: ARCHIVED_BOARD_CODE }, 409)
    }
    if (current && (current.rev ?? 0) !== baseRev) return c.json({ error: 'moved past', item: current }, 409)

    // Which act the change is. A note is `item.comment` — the door — and anything else is
    // `item.write`, which both the role and the credential have to allow. Judged after the revision,
    // so a Viewer whose base is stale is told to catch up rather than refused.
    if (!commentOnly(current, item, allowed.user.id)) {
      const refused = refusalFor(allowed, 'item.write')
      if (refused) return c.json(refused, 403)
    }

    // The browser sends its whole card, including history and ticks it knows. On an ordinary write
    // the caller is the author and creator; the server owns those fields instead of trusting the
    // copy, and a rewritten existing entry is refused rather than applied.
    const priorLog = new Set((current?.log ?? []).map((entry) => entry.id))
    const needsUsers = (item.log ?? []).some(
      (entry) => !priorLog.has(entry.id) && entry.kind === 'noted' && entry.note?.includes('@'),
    )
    if (!current || needsUsers) await ensurePersonRow(allowed.db, allowed.workspaceId, allowed.user)
    const users = needsUsers ? await readUsers(allowed.db, allowed.workspaceId) : []
    const via = await tokenVia(allowed.db, allowed.tokenId)
    const attributed = attributeOrdinaryWrite({
      incoming: item,
      current,
      actorId: allowed.user.id,
      ...(via ? { via } : {}),
      users,
    })
    if (!attributed.ok) return c.json({ error: attributed.message }, attributed.status)
    const authored = attributed.item

    // A new or re-dated target window must be real days, with its start never after its end. An
    // old stored row is not blocked from other edits merely because its legacy dates are odd;
    // changing one of those dates brings the window under the rule.
    const datesChanged =
      !current ||
      current.targetStartDate !== authored.targetStartDate ||
      current.targetEndDate !== authored.targetEndDate
    if (datesChanged) {
      for (const name of ['targetStartDate', 'targetEndDate'] as const) {
        const value = authored[name]
        if (value !== undefined && !isIsoDay(value)) {
          return c.json({ error: `${name} must be a real YYYY-MM-DD day` }, 422)
        }
      }
      if (targetWindowReversed(authored.targetStartDate, authored.targetEndDate)) {
        return c.json({ error: 'target start must be on or before target end' }, 422)
      }
    }

    // A parent is an edge beside the item, so the write that changes it says which one it means.
    // `undefined` leaves the hierarchy alone; `null` detaches. The app sends it only on the acts
    // that change a parent, so an ordinary edit never touches the edges.
    if (body?.parentId !== undefined && body.parentId !== null && typeof body.parentId !== 'string') {
      return c.json({ error: 'parentId must be an item id, or null to detach' }, 400)
    }
    const changesParent = body?.parentId !== undefined
    const parentId = typeof body?.parentId === 'string' && body.parentId ? body.parentId : undefined

    // The state the change is based on, for the health comparison a write can move. Only the graph
    // is read — settings, templates and the rest of the workspace cannot change a health reading —
    // and the after graph is derived from it after the write, because a card's own fields are the
    // only thing this endpoint moves.
    const beforeGraph = await readGraph(allowed.db, allowed.workspaceId)

    const stored = { ...authored, rev: baseRev + 1, updatedAt: Date.now() }
    if (changesParent && current && inDiscovery(id, beforeGraph)) {
      return c.json({ error: 'a discovery option has no parent until it is committed' }, 422)
    }
    if (changesParent && parentId) {
      // A new card is not in the graph yet; the domain's rule is asked about the card being made.
      const known = current ? beforeGraph : { ...beforeGraph, items: [...beforeGraph.items, stored] }
      if (!canSetParent(id, parentId, known, beforeGraph.issueTypes)) {
        return c.json({ error: 'a parent must be an initiative, and nothing can be its own ancestor' }, 422)
      }
    }

    const applied = await writeItemAndPlacements(allowed.db, stored, [], allowed.workspaceId, {
      baseRev,
      ...(key && fingerprint ? { key, fingerprint } : {}),
      ...(changesParent ? { parentId: parentId ?? null } : {}),
    })
    if (!applied) {
      if (key) {
        const replay = await appliedItemOf(allowed.db, key)
        if (replay) {
          if (replay.fingerprint !== fingerprint) {
            return c.json({ error: 'this idempotency key was used for a different request' }, 409)
          }
          return c.json({ item: (await readItem(allowed.db, id, allowed.workspaceId)) ?? null, applied: true })
        }
      }
      const latest = await readItem(allowed.db, id, allowed.workspaceId)
      if (!latest && (await itemBelongsElsewhere(allowed.db, id, allowed.workspaceId))) {
        return c.json({ error: 'no such item' }, 404)
      }
      return c.json({ error: 'moved past', item: latest ?? null }, 409)
    }
    // The change is announced only after it landed: a nudge for a write that failed would make a
    // second device read the feed for nothing.
    await runtime.live?.publish(c.env, WORKSPACE_ID, stored.rev ?? 0)
    // Webhooks are a post-write reading, never part of the write. `emitItemChange` catches its own
    // failures, so a receiver being down cannot turn a saved card into an error.
    await emitItemChange(allowed.db, allowed.workspaceId, current, stored, beforeGraph, allowed.user.id, {
      graph: graphWithItem(beforeGraph, stored),
      issueTypes: beforeGraph.issueTypes,
    })
    return c.json({ item: stored })
  })

  /**
   * Map or unmap an initiative's objective from the app.
   *
   * Attribution is a relationship rather than a card field, so it does not ride the item or the
   * design document. This route is the session half of the operation `/api/v1` and MCP call: one
   * transaction replaces the attribution edge, and the initiative's decomposition parent is not
   * touched. The role matrix's `item.attribute` is the authority; the portfolio's direct control
   * additionally hides itself without `objective.write`.
   */
  const attribution = async (c: Context<{ Bindings: object }>, mapped: boolean): Promise<Response> => {
    const allowed = await requireWorkspace(c, runtime, 'item.attribute')
    if (allowed instanceof Response) return allowed
    const access = await itemAccess(allowed, c.req.param('itemId') ?? '', 'item.attribute')
    if (!access.visible) return c.json({ error: 'no such item' }, 404)
    if (!access.allowed) return c.json({ error: 'you cannot change that card on this board' }, 403)
    const caller: OpCaller = {
      db: allowed.db,
      user: allowed.user,
      tokenId: allowed.tokenId ?? '',
      scopes: allowed.scopes ?? [],
      workspaceId: allowed.workspaceId,
      role: allowed.workspaceRole,
    }
    const result = await mapInitiative(
      caller,
      c.req.param('objectiveId') ?? '',
      c.req.param('itemId') ?? '',
      mapped,
      allowed.tokenId ? `token:${allowed.tokenId}` : tabOf(c),
    )
    if (result.ok) return c.json(result.value)
    return c.json(
      { error: result.error.message, code: result.error.code, ...result.error.details },
      result.error.status,
    )
  }
  routes.post('/objectives/:objectiveId/initiatives/:itemId', (c) => attribution(c, true))
  routes.delete('/objectives/:objectiveId/initiatives/:itemId', (c) => attribution(c, false))

  return routes
}

/**
 * Whether a change is a comment and nothing more — the one write a Viewer may make.
 *
 * Every field but the log must be exactly what is stored, the stored log must be an unchanged
 * prefix of the incoming one, and each entry appended must be a note attributed to the caller or
 * to nobody. Anything else — a title, a tag, a checklist, a log entry that rewrites history or
 * claims another author — is refused by the same door an editor walks through.
 *
 * Comparing by value rather than by JSON, because the two sides are built by different code (the
 * store writes, the reader reads) and key order is not a fact about a card.
 */
function commentOnly(stored: Item | undefined, incoming: Item, byId: string): boolean {
  // An item the server has never seen would be a creation, and creating is `item.write`.
  if (!stored) return false

  const keys = new Set([...Object.keys(stored), ...Object.keys(incoming)])
  keys.delete('log')
  keys.delete('rev')
  // Creation metadata is never the commenter's to change: the write preserves what is stored, so
  // a client that does not carry the server's copy does not make an ordinary note look like one.
  keys.delete('createdById')
  keys.delete('createdAt')
  keys.delete('updatedAt')
  for (const key of keys) {
    const field = key as keyof Item
    if (!same(stored[field], incoming[field])) return false
  }

  // A client no longer holds the whole history, so the incoming log is not a prefix of the stored
  // one: it is whatever this browser knows. An entry the server already has must be unchanged — a
  // write may append, never rewrite — and every entry that is new must be a note by this person.
  const known = new Map((stored.log ?? []).map((entry) => [entry.id, entry]))
  const added: ItemLogEntry[] = []
  for (const entry of incoming.log ?? []) {
    const existing = known.get(entry.id)
    if (existing) {
      if (!same(existing, entry)) return false
      continue
    }
    added.push(entry)
  }
  if (!added.length) return false
  return added.every((entry) => entry.kind === 'noted' && (!entry.by || entry.by === byId))
}

/** Deep equality, ignoring key order: an array by position, an object by its own keys. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const one = a as Record<string, unknown>
  const two = b as Record<string, unknown>
  const keys = Object.keys(one)
  if (keys.length !== Object.keys(two).length) return false
  return keys.every((key) => key in two && same(one[key], two[key]))
}
