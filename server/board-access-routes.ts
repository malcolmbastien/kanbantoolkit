/**
 * Board user access: who may see a board, and what role each person has on it.
 *
 * Only an account Admin or that board's Administrator may read or change this list. Access reads
 * and writes are live — every request resolves them again — and the write is one guarded transaction
 * with an audit row.
 */

import { Hono } from 'hono'
import { requireWorkspace } from './access'
import { covers } from '../src/domain/scopes'
import { statement } from './audit'
import { boardRoleFor, defaultBoardRole, isBoardRoleGrant, type BoardAccessMode, type BoardRoleGrant, type Role } from '../src/domain/roles'
import { effectiveRole } from './grants'
import { canBoardActor, actorFromCaller } from './board-access'
import { boardIsArchived } from './workspace/archived'
import { ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE } from './workspace/archived'
import type { Runtime } from './runtime'

interface BoardRow {
  id: string
  access_mode: string | null
}

interface MemberEntry {
  userId: string
  name: string
  email: string
  accountRole: Role
  role: BoardRoleGrant
  explicit: boolean
}

async function workspaceMembers(db: Parameters<typeof effectiveRole>[0], workspaceId: string): Promise<Array<{ id: string; name: string; email: string }>> {
  return db.all<{ id: string; name: string; email: string }>(
    `SELECT u.id, u.name, u.email FROM users u
      WHERE u.status = 'active'
        AND (
          EXISTS (SELECT 1 FROM workspace_members w WHERE w.workspace_id = ?1 AND w.user_id = u.id)
          OR EXISTS (
            SELECT 1 FROM group_members m
              JOIN groups g ON g.id = m.group_id AND g.active = 1
              JOIN group_workspace_roles r ON r.group_id = g.id AND r.workspace_id = ?1
             WHERE m.user_id = u.id
          )
        )
      ORDER BY u.name, u.id`,
    [workspaceId],
  )
}

async function readAccess(
  db: Parameters<typeof effectiveRole>[0],
  workspaceId: string,
  board: BoardRow,
): Promise<{ accessMode: BoardAccessMode; members: MemberEntry[] }> {
  const accessMode: BoardAccessMode = board.access_mode === 'private' ? 'private' : 'workspace'
  const [people, grants] = await Promise.all([
    workspaceMembers(db, workspaceId),
    db.all<{ user_id: string; role: string }>(
      'SELECT user_id, role FROM board_members WHERE workspace_id = ?1 AND board_id = ?2',
      [workspaceId, board.id],
    ),
  ])
  const override = new Map(grants.filter((row) => isBoardRoleGrant(row.role)).map((row) => [row.user_id, row.role as BoardRoleGrant]))
  const members: MemberEntry[] = []
  for (const person of people) {
    const grant = await effectiveRole(db, person.id, workspaceId)
    const accountRole: Role = grant?.role ?? 'viewer'
    const explicit = override.get(person.id)
    const role = boardRoleFor(accountRole, accessMode, explicit) ?? 'none'
    members.push({
      userId: person.id,
      name: person.name,
      email: person.email,
      accountRole,
      role,
      explicit: explicit !== undefined,
    })
  }
  return { accessMode, members }
}

export function boardAccessRoutes(runtime: Runtime) {
  const routes = new Hono<{ Bindings: object }>()

  const boardOf = async (db: Parameters<typeof effectiveRole>[0], workspaceId: string, boardId: string) =>
    db.get<BoardRow>('SELECT id, access_mode FROM boards WHERE workspace_id = ?1 AND id = ?2', [workspaceId, boardId])

  const authorize = async (c: Parameters<typeof requireWorkspace>[0], boardId: string) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed
    const board = await boardOf(allowed.db, allowed.workspaceId, boardId)
    if (!board) return c.json({ error: 'no such board' }, 404) as unknown as Response
    const actor = actorFromCaller(allowed)
    if (!(await canBoardActor(actor, boardId, 'board.read'))) {
      return c.json({ error: 'no such board' }, 404) as unknown as Response
    }
    if (!(await canBoardActor(actor, boardId, 'board.access'))) {
      return c.json({ error: 'only a board administrator may manage board access' }, 403) as unknown as Response
    }
    return { allowed, board }
  }

  routes.get('/boards/:boardId/access', async (c) => {
    const checked = await authorize(c, c.req.param('boardId'))
    if (checked instanceof Response) return checked
    const access = await readAccess(checked.allowed.db, checked.allowed.workspaceId, checked.board)
    return c.json(access)
  })

  routes.put('/boards/:boardId/access', async (c) => {
    const checked = await authorize(c, c.req.param('boardId'))
    if (checked instanceof Response) return checked
    const { allowed, board } = checked
    if (allowed.scopes && !covers(allowed.scopes, 'board.access')) {
      return c.json({ error: 'this credential may not board.access' }, 403) as unknown as Response
    }
    if (await boardIsArchived(allowed.db, allowed.workspaceId, board.id)) {
      return c.json({ error: ARCHIVED_BOARD_MESSAGE, code: ARCHIVED_BOARD_CODE }, 409) as unknown as Response
    }
    const body = (await c.req.json().catch(() => null)) as {
      accessMode?: unknown
      members?: unknown
    } | null
    if (!body || (body.accessMode !== undefined && body.accessMode !== 'workspace' && body.accessMode !== 'private')) {
      return c.json({ error: 'accessMode must be workspace or private' }, 400)
    }
    const accessMode: BoardAccessMode =
      body.accessMode === 'private' ? 'private' : body.accessMode === 'workspace' ? 'workspace' : board.access_mode === 'private' ? 'private' : 'workspace'
    const incoming = body.members
    if (incoming !== undefined && !Array.isArray(incoming)) return c.json({ error: 'members must be a list' }, 400)

    const people = await workspaceMembers(allowed.db, allowed.workspaceId)
    const roles = new Map<string, Role>()
    for (const person of people) {
      const grant = await effectiveRole(allowed.db, person.id, allowed.workspaceId)
      roles.set(person.id, grant?.role ?? 'viewer')
    }
    const overrides: Array<{ userId: string; role: BoardRoleGrant }> = []
    if (Array.isArray(incoming)) {
      const seen = new Set<string>()
      for (const raw of incoming) {
        if (!raw || typeof raw !== 'object') return c.json({ error: 'each member needs a userId and role' }, 400)
        const entry = raw as { userId?: unknown; role?: unknown }
        const userId = typeof entry.userId === 'string' ? entry.userId : ''
        if (!userId || !roles.has(userId)) return c.json({ error: 'every member must belong to this workspace' }, 422)
        if (seen.has(userId)) return c.json({ error: 'a member may only appear once' }, 422)
        seen.add(userId)
        if (!isBoardRoleGrant(entry.role)) return c.json({ error: 'role must be none, reader, user, manager or admin' }, 422)
        const accountRole = roles.get(userId)!
        if (accountRole === 'admin') continue
        if (accountRole === 'viewer' && entry.role !== 'none' && entry.role !== 'reader') {
          return c.json({ error: 'a Board Reader may only hold the Reader board role' }, 422)
        }
        const defaultRole = defaultBoardRole(accountRole)
        if (accessMode === 'workspace' && (entry.role === 'none' || entry.role !== defaultRole)) {
          overrides.push({ userId, role: entry.role })
        } else if (accessMode === 'private' && entry.role !== 'none') {
          overrides.push({ userId, role: entry.role })
        }
      }
    }

    const rows = overrides.map(({ userId, role }) => ({ userId, role }))
    const statements = [
      { sql: 'DELETE FROM board_members WHERE workspace_id = ?1 AND board_id = ?2', params: [allowed.workspaceId, board.id] },
      ...rows.map((row) => ({
        sql: `INSERT INTO board_members (workspace_id, board_id, user_id, role, created_by)
              VALUES (?1, ?2, ?3, ?4, ?5)`,
        params: [allowed.workspaceId, board.id, row.userId, row.role, allowed.user.id],
      })),
      { sql: 'UPDATE boards SET access_mode = ?1 WHERE workspace_id = ?2 AND id = ?3', params: [accessMode, allowed.workspaceId, board.id] },
      statement({
        actorId: allowed.user.id,
        action: 'board.access',
        targetType: 'board',
        targetId: board.id,
        data: { accessMode, grants: rows.length },
      }),
    ]
    await allowed.db.batch(statements)
    const access = await readAccess(allowed.db, allowed.workspaceId, { id: board.id, access_mode: accessMode })
    return c.json(access)
  })

  return routes
}
