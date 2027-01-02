/**
 * Who is asking, and what they may do.
 *
 * There are two permission layers and no instance-role axis:
 *
 * - **Account role** (`workspace_members.role`, or a group grant): Admin, Board Creator (stored as
 *   `editor`) or Board Reader (stored as `viewer`). It decides account-wide actions and the default
 *   role on workspace-visible boards.
 * - **Board role** (per board, resolved by `server/board-access.ts`): No Access, Reader, User, Manager
 *   or Administrator. Board routes ask that layer for the board they touch.
 *
 * The door reads the tables on every request — a removal or demotion is visible on the next request.
 * Nothing is cached in the session or the process.
 */

import type { Context } from 'hono'
import { getCookie } from 'hono/cookie'
import { can } from '../src/domain/roles'
import type { Action, Role } from '../src/domain/roles'
import { covers, type Scope } from '../src/domain/scopes'
import { sessionCookie, sessionCookieName, userForToken } from './auth/session'
import type { AuthUser } from './auth/session'
import type { Database } from './db'
import { effectiveRole } from './grants'
import { schemaVersion } from './migrate'
import type { Runtime } from './runtime'
import { callerForSecret } from './tokens'
import { REQUIRED_SCHEMA } from './workspace/schema'

export interface Caller {
  db: Database
  user: AuthUser
  /**
   * What a bearer credential may reach, when the caller is a token. `undefined` means a session —
   * a person at a browser, holding everything their role grants. A token can only ever narrow that,
   * never widen it: the role is still read from the tables on every request.
   */
  scopes?: Scope[]
  /** Which token this is, for the audit trail and for "revoke the one that is calling". */
  tokenId?: string
}

export interface WorkspaceCaller extends Caller {
  /** The workspace this request is about — resolved here, never taken on trust from the browser. */
  workspaceId: string
  /** The account role: `admin`, `editor` (Board Creator) or `viewer` (Board Reader). */
  workspaceRole: Role
  /** Where that role came from: `direct`, or `group:<name>`. */
  roleSource: string
}

type Hono = Context<{ Bindings: object }>

/**
 * Which workspace a request is about — chosen by the server, and only ever one the caller is in.
 * The first argument is the database; the third is the requested workspace id (some older callers
 * passed the instance-admin flag as a third argument, which is ignored now that the distinction is
 * gone). Nothing else is consulted — never a header, body or cookie.
 */
export async function resolveWorkspace(
  db: Database,
  userId: string,
  requested?: string | boolean,
  legacyRequested?: string,
): Promise<{ id: string; role: Role; source: string } | undefined> {
  const wanted = typeof requested === 'string' ? requested : legacyRequested
  const memberships = await db.all<{ workspace_id: string }>(
    `SELECT workspace_id FROM workspace_members WHERE user_id = ?1
     UNION
     SELECT r.workspace_id FROM group_members m
       JOIN groups g ON g.id = m.group_id AND g.active = 1
       JOIN group_workspace_roles r ON r.group_id = g.id
      WHERE m.user_id = ?1
     ORDER BY workspace_id`,
    [userId],
  )
  const member = (id: string) => memberships.some((row) => row.workspace_id === id)

  if (wanted) {
    if (!member(wanted)) return undefined
    const grant = await effectiveRole(db, userId, wanted)
    return grant ? { id: wanted, ...grant } : undefined
  }

  const first = memberships[0]?.workspace_id
  if (!first) return undefined
  const grant = await effectiveRole(db, userId, first)
  return grant ? { id: first, ...grant } : undefined
}

/**
 * The two questions a permission is, in one place: the account role (or resolved board role) and the
 * token's scope. Both answers are 403, with different sentences so the reader knows which ceiling
 * stopped them.
 */
export function refusalFor(
  caller: { workspaceRole: Role; scopes?: Scope[] },
  action: Action,
): { error: string } | undefined {
  if (!can(caller.workspaceRole, action)) return { error: `a ${caller.workspaceRole} may not ${action}` }
  if (caller.scopes && !covers(caller.scopes, action)) return { error: `this credential may not ${action}` }
  return undefined
}

function fail(c: Hono, body: Record<string, unknown>, status: 401 | 403 | 404 | 503): Response {
  return c.json(body, status) as unknown as Response
}

/** The session, and the door. */
export async function requireUser(c: Hono, runtime: Runtime): Promise<Caller | Response> {
  const db = runtime.database(c.env)
  if (!db) return fail(c, { error: 'not configured' }, 503)

  const bearer = bearerOf(c.req.header('authorization'))
  let user: AuthUser | undefined
  let scopes: Scope[] | undefined
  let tokenId: string | undefined

  if (bearer) {
    const found = await callerForSecret(db, bearer)
    if (!found) return fail(c, { error: 'that credential is not valid' }, 401)
    user = found.user
    scopes = found.scopes
    tokenId = found.tokenId
  } else {
    const token = getCookie(c, sessionCookie(c.env, c.req.raw).name)
    if (!token) return fail(c, { error: 'sign in to use this workspace' }, 401)
    user = await userForToken(db, token)
    if (!user) return fail(c, { error: 'sign in to use this workspace' }, 401)
  }

  if (c.req.method !== 'GET' && (await schemaVersion(db)) < REQUIRED_SCHEMA) {
    return fail(c, { error: 'this instance has not finished migrating' }, 503)
  }

  return { db, user, ...(scopes ? { scopes, tokenId } : {}) }
}

/** The secret in `Authorization: Bearer …`, or nothing. Only the scheme this server issues. */
function bearerOf(header: string | undefined): string | undefined {
  const match = /^Bearer\s+(\S+)$/i.exec(header ?? '')
  return match?.[1]
}

/** The same door for a WebSocket upgrade, which carries a cookie and URL rather than a Context. */
export async function workspaceCallerFromCookie(
  db: Database,
  env: unknown,
  cookieHeader: string | undefined,
  url: string,
  action: Action,
): Promise<WorkspaceCaller | undefined> {
  const name = sessionCookieName(env, url)
  const token = (cookieHeader ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1)
  if (!token) return undefined

  const user = await userForToken(db, token)
  if (!user) return undefined

  const resolved = await resolveWorkspace(db, user.id, undefined)
  if (!resolved || !can(resolved.role, action)) return undefined

  return {
    db,
    user,
    workspaceId: resolved.id,
    workspaceRole: resolved.role,
    roleSource: resolved.source,
  }
}

/**
 * Account administration: the people, invitations, groups, backups, audit and settings. This is the
 * account Admin role — there is no separate instance administrator.
 */
export async function requireAccountAdmin(c: Hono, runtime: Runtime): Promise<WorkspaceCaller | Response> {
  const caller = await requireWorkspace(c, runtime, 'workspace.members')
  if (caller instanceof Response) return caller
  if (caller.workspaceRole !== 'admin') return fail(c, { error: 'administrators only' }, 403)
  return caller
}

/**
 * The workspace, and the account action in it.
 *
 * A person who is not a member sees 404: there is nothing here for them, and saying "403" would
 * confirm the workspace exists. Board-specific actions are checked per board by `board-access.ts`
 * using the board role; this door uses the account role's default board role.
 */
export async function requireWorkspace(
  c: Hono,
  runtime: Runtime,
  action: Action,
): Promise<WorkspaceCaller | Response> {
  const caller = await requireUser(c, runtime)
  if (caller instanceof Response) return caller

  const resolved = await resolveWorkspace(caller.db, caller.user.id, c.req.param('workspaceId'))
  if (!resolved) return fail(c, { error: 'no such workspace' }, 404)

  const refused = refusalFor({ workspaceRole: resolved.role, scopes: caller.scopes }, action)
  if (refused) return fail(c, refused, 403)

  return { ...caller, workspaceId: resolved.id, workspaceRole: resolved.role, roleSource: resolved.source }
}
