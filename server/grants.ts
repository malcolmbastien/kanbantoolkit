/**
 * Grant queries: the role a person holds here, and who administers the workspace.
 *
 * Route-free on purpose: the request door (`access.ts`) and the group routes both read these
 * rules, and the door must not import the Hono routes just to ask whether somebody is an editor.
 * No framework, no audit and no HTTP status lives here — only the union of direct seats and active
 * group grants, in one place so every surface gets the same answer.
 */

import type { Role } from '../src/domain/roles'
import type { Database } from './db'

export const RANK: Record<Role, number> = { viewer: 1, editor: 2, admin: 3 }
export const ROLES: Role[] = ['viewer', 'editor', 'admin']

export interface Grant {
  role: Role
  /** `direct`, `instance` (the administrator's bypass), or `group:<name>`. */
  source: string
  /** The group's name, when the grant came from one. */
  groupName?: string
}

/**
 * The highest of a direct role and a set of group grants — the same rule `effectiveRole` applies,
 * for a list that has already read the rows in bulk.
 */
export function strongestGrant(
  direct: string | null | undefined,
  grants: Array<{ role: string; name: string }>,
): Grant | undefined {
  const candidates: Array<{ role: Role; source: string; groupName?: string }> = []
  if (direct && (ROLES as string[]).includes(direct)) candidates.push({ role: direct as Role, source: 'direct' })
  for (const grant of grants) {
    if (!(ROLES as string[]).includes(grant.role)) continue
    candidates.push({ role: grant.role as Role, source: `group:${grant.name}`, groupName: grant.name })
  }
  return candidates.reduce<Grant | undefined>((winner, candidate) => {
    if (!winner) return candidate
    if (RANK[candidate.role] > RANK[winner.role]) return candidate
    // A tie keeps the direct row, so "why am I an editor" has one answer rather than two.
    if (RANK[candidate.role] === RANK[winner.role] && candidate.source === 'direct') return candidate
    return winner
  }, undefined)
}

/** Where a role came from, in words a screen can print. */
export function describeGrant(grant: Grant): string {
  if (grant.source === 'direct') return 'directly'
  if (grant.source === 'instance') return 'as an instance administrator'
  return `via ${grant.groupName ?? 'a group'}`
}

/**
 * The role a person has here, and where it came from.
 *
 * The union is read in one statement rather than assembled in the caller, so every path that asks
 * gets the same answer — the middleware, the member list, and the people screen.
 */
export async function effectiveRole(db: Database, userId: string, workspaceId: string): Promise<Grant | undefined> {
  const rows = await db.all<{ role: string; group_name: string | null }>(
    `SELECT w.role AS role, NULL AS group_name
       FROM workspace_members w
      WHERE w.workspace_id = ?2 AND w.user_id = ?1
     UNION ALL
     SELECT r.role AS role, g.name AS group_name
       FROM group_workspace_roles r
       JOIN groups g ON g.id = r.group_id
       JOIN group_members m ON m.group_id = g.id AND m.user_id = ?1
      WHERE r.workspace_id = ?2 AND g.active = 1`,
    [userId, workspaceId],
  )

  let best: Grant | undefined
  for (const row of rows) {
    const role = (ROLES as string[]).includes(row.role) ? (row.role as Role) : undefined
    if (!role) continue
    const candidate: Grant =
      row.group_name === null ? { role, source: 'direct' } : { role, source: `group:${row.group_name}`, groupName: row.group_name }
    // Highest wins; a tie keeps the direct row or the first group by name, so the answer is stable
    // rather than whatever order the database happened to return.
    if (!best || RANK[role] > RANK[best.role]) best = candidate
    else if (RANK[role] === RANK[best.role] && best.source !== 'direct' && candidate.source === 'direct') best = candidate
  }
  return best
}

/**
 * Everybody who administers this workspace — directly, or through an active group.
 *
 * This is the count the last-administrator rule is written against. `except` simulates the change
 * being judged: a group losing its grant, or one person leaving one group, so the answer is "who
 * would be left" rather than "who is left now".
 */
export async function workspaceAdminIds(
  db: Database,
  workspaceId: string,
  except?: { groupId: string; userId?: string },
): Promise<Set<string>> {
  const params: unknown[] = [workspaceId]
  // A group losing its grant (or being deactivated or deleted) stops counting entirely; one person
  // leaving a group stops counting through *that* group, and may still count through another.
  const withoutGroup = except && !except.userId ? `AND m.group_id <> ?${params.length + 1}` : ''
  if (except && !except.userId) params.push(except.groupId)
  const withoutMember =
    except?.userId ? `AND NOT (m.group_id = ?${params.length + 1} AND m.user_id = ?${params.length + 2})` : ''
  if (except?.userId) params.push(except.groupId, except.userId)

  const rows = await db.all<{ id: string }>(
    `SELECT u.id
       FROM users u
      WHERE u.status = 'active'
        AND (
          EXISTS (
            SELECT 1 FROM workspace_members w
             WHERE w.user_id = u.id AND w.workspace_id = ?1 AND w.role = 'admin'
          )
          OR EXISTS (
            SELECT 1 FROM group_members m
              JOIN groups g ON g.id = m.group_id AND g.active = 1
              JOIN group_workspace_roles r
                ON r.group_id = g.id AND r.workspace_id = ?1 AND r.role = 'admin'
             WHERE m.user_id = u.id ${withoutGroup} ${withoutMember}
          )
        )`,
    params,
  )
  return new Set(rows.map((row) => row.id))
}

/**
 * Would this change leave the workspace with nobody who can administer it?
 *
 * The same shape as the person-level rule, applied to the grant rather than to the person: a
 * workspace somebody cannot administer is one nobody can repair.
 */
export async function leavesNoAdmin(
  db: Database,
  workspaceId: string,
  except?: { groupId: string; userId?: string },
): Promise<boolean> {
  return (await workspaceAdminIds(db, workspaceId, except)).size === 0
}

export const NO_ADMIN = 'This would leave nobody able to administer this workspace. Give somebody the role first.'
