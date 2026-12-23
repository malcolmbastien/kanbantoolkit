/**
 * Groups: a role granted once to many.
 *
 * A group is a name, the people in it, and — per workspace — the role it carries. It is not a
 * container for permissions: there is no tree, nothing is inherited, and the permission check does
 * not know groups exist. It asks `effectiveRole`, which reads the union of the direct
 * `workspace_members` row and every *active* group's grant for that workspace, and answers the
 * highest role with the source it came from — because "why am I an editor?" deserves an answer,
 * and "because Platform Leads says so" is one.
 *
 * Two things are deliberately absent. **Nesting** (R5): a group has no parent column, so a cycle is
 * not prevented but impossible. And **any authority of its own**: an inactive group grants nothing,
 * immediately, and a group can never grant a role its assigner does not hold.
 *
 * The last-administrator rule (R4) reads the same union: a person made an administrator only by a
 * group is an administrator, so removing that group's grant is refused exactly as removing the last
 * person is.
 */

import { Hono } from 'hono'
import { requireInstanceAdmin } from './access'
import { statement } from './audit'
import { WORKSPACE_ID } from './auth/session'
import type { Role } from '../src/domain/roles'
import { commitGuarded, type Database } from './db'
import { effectiveRole, leavesNoAdmin, NO_ADMIN, RANK, ROLES } from './grants'
import { otherWorkspaceAdminWithoutGroup, otherWorkspaceAdminWithoutGroupMember } from './roster-sql'
import type { Runtime } from './runtime'

export { describeGrant, effectiveRole, leavesNoAdmin, NO_ADMIN, strongestGrant, workspaceAdminIds, type Grant } from './grants'

interface GroupRow {
  id: string
  name: string
  description: string | null
  active: number
  created_at: string
}

interface GroupMemberRow {
  group_id: string
  user_id: string
  name: string
  email: string
}

export function groupsRoutes(runtime: Runtime) {
  const routes = new Hono<{ Bindings: object }>()

  /** The role the caller may hand out here: nobody grants more than they hold. */
  async function grantable(db: Database, callerId: string, instanceRole: string, workspaceId: string): Promise<Role> {
    if (instanceRole === 'admin') return 'admin'
    return (await effectiveRole(db, callerId, workspaceId))?.role ?? 'viewer'
  }

  async function groupOf(db: Database, id: string): Promise<GroupRow | undefined> {
    return db.get<GroupRow>('SELECT id, name, description, active, created_at FROM groups WHERE id = ?1', [id])
  }

  /**
   * Every group, with the people in it and the role it carries here.
   *
   * Read whole rather than paged: a team has tens of groups, and one screen reads all of them. The
   * member list carries names because the screen's job is to answer "who is in this one?" without a
   * second request per row.
   */
  routes.get('/', async (c) => {
    const caller = await requireInstanceAdmin(c, runtime)
    if (caller instanceof Response) return caller

    const groups = await caller.db.all<GroupRow>('SELECT id, name, description, active, created_at FROM groups ORDER BY name')
    const members = await caller.db.all<GroupMemberRow>(
      `SELECT m.group_id, m.user_id, u.name, u.email
         FROM group_members m JOIN users u ON u.id = m.user_id
        ORDER BY u.name`,
    )
    const roles = await caller.db.all<{ group_id: string; workspace_id: string; role: string }>(
      'SELECT group_id, workspace_id, role FROM group_workspace_roles',
    )

    return c.json({
      workspaceId: WORKSPACE_ID,
      groups: groups.map((group) => ({
        id: group.id,
        name: group.name,
        description: group.description ?? undefined,
        active: group.active === 1,
        createdAt: group.created_at,
        members: members
          .filter((member) => member.group_id === group.id)
          .map((member) => ({ id: member.user_id, name: member.name, email: member.email })),
        roles: Object.fromEntries(roles.filter((role) => role.group_id === group.id).map((role) => [role.workspace_id, role.role])),
      })),
    })
  })

  routes.post('/', async (c) => {
    const caller = await requireInstanceAdmin(c, runtime)
    if (caller instanceof Response) return caller

    const body = (await c.req.json().catch(() => null)) as { name?: unknown; description?: unknown } | null
    const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 80) : ''
    if (!name) return c.json({ error: 'a name is required' }, 400)
    const description = typeof body?.description === 'string' ? body.description.trim().slice(0, 500) || null : null

    const existing = await caller.db.get('SELECT 1 AS seen FROM groups WHERE lower(name) = lower(?1)', [name])
    if (existing) return c.json({ error: 'there is already a group with that name' }, 409)

    const id = `grp-${crypto.randomUUID()}`
    await caller.db.batch([
      {
        sql: 'INSERT INTO groups (id, name, description, created_by) VALUES (?1, ?2, ?3, ?4)',
        params: [id, name, description, caller.user.id],
      },
      statement({ actorId: caller.user.id, action: 'group.create', targetType: 'group', targetId: id, data: { name } }),
    ])

    return c.json({ id, name, description: description ?? undefined, active: true, members: [], roles: {} }, 201)
  })

  /** The name, the words, and whether it is on — one route, because they are one thing. */
  routes.patch('/:id', async (c) => {
    const caller = await requireInstanceAdmin(c, runtime)
    if (caller instanceof Response) return caller

    const group = await groupOf(caller.db, c.req.param('id'))
    if (!group) return c.json({ error: 'no such group' }, 404)

    const body = (await c.req.json().catch(() => null)) as { name?: unknown; description?: unknown; active?: unknown } | null
    const updates: Record<string, string | number | null> = {}

    if (body && 'name' in body) {
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : ''
      if (!name) return c.json({ error: 'a name is required' }, 400)
      const clash = await caller.db.get(
        'SELECT 1 AS seen FROM groups WHERE lower(name) = lower(?1) AND id <> ?2',
        [name, group.id],
      )
      if (clash) return c.json({ error: 'there is already a group with that name' }, 409)
      updates.name = name
    }
    if (body && 'description' in body) {
      updates.description = typeof body.description === 'string' ? body.description.trim().slice(0, 500) || null : null
    }
    if (body && 'active' in body) {
      if (typeof body.active !== 'boolean') return c.json({ error: 'active must be true or false' }, 400)
      // Turning a group off is a grant disappearing; it must not take the last administrator with it.
      if (!body.active && (await leavesNoAdmin(caller.db, WORKSPACE_ID, { groupId: group.id }))) {
        return c.json({ error: NO_ADMIN }, 409)
      }
      updates.active = body.active ? 1 : 0
    }

    if (!Object.keys(updates).length) return c.json({ error: 'nothing to change' }, 400)

    const columns = Object.keys(updates)
    const removesGrant = updates.active === 0 && group.active === 1
    const applied = await commitGuarded(
      caller.db,
      removesGrant
        ? {
            sql: `UPDATE groups SET id = id WHERE id = ?1 AND (${otherWorkspaceAdminWithoutGroup('?2', '?1')})`,
            params: [group.id, WORKSPACE_ID],
          }
        : { sql: 'UPDATE groups SET id = id WHERE id = ?1', params: [group.id] },
      [
        {
          sql: `UPDATE groups SET ${columns.map((column, index) => `${column} = ?${index + 1}`).join(', ')} WHERE id = ?${columns.length + 1}`,
          params: [...Object.values(updates), group.id],
        },
        statement({
          actorId: caller.user.id,
          action: 'group.edit',
          targetType: 'group',
          targetId: group.id,
          data: { fields: columns, ...(typeof updates.active === 'number' ? { active: updates.active === 1 } : {}) },
        }),
      ],
    )
    if (!applied) return c.json({ error: NO_ADMIN }, 409)

    return c.json({ id: group.id })
  })

  /** Gone, not hidden: an inactive group is the reversible answer to a role that is not wanted now. */
  routes.delete('/:id', async (c) => {
    const caller = await requireInstanceAdmin(c, runtime)
    if (caller instanceof Response) return caller

    const group = await groupOf(caller.db, c.req.param('id'))
    if (!group) return c.json({ error: 'no such group' }, 404)

    // Deleting a *live* group is the same change as deactivating it, for the count's purposes.
    if (group.active === 1 && (await leavesNoAdmin(caller.db, WORKSPACE_ID, { groupId: group.id }))) {
      return c.json({ error: NO_ADMIN }, 409)
    }

    const applied = await commitGuarded(
      caller.db,
      group.active === 1
        ? {
            sql: `UPDATE groups SET id = id WHERE id = ?1 AND (${otherWorkspaceAdminWithoutGroup('?2', '?1')})`,
            params: [group.id, WORKSPACE_ID],
          }
        : { sql: 'UPDATE groups SET id = id WHERE id = ?1', params: [group.id] },
      [
        { sql: 'DELETE FROM groups WHERE id = ?1', params: [group.id] },
        statement({
          actorId: caller.user.id,
          action: 'group.delete',
          targetType: 'group',
          targetId: group.id,
          data: { name: group.name },
        }),
      ],
    )
    if (!applied) return c.json({ error: NO_ADMIN }, 409)

    return c.body(null, 204)
  })

  routes.post('/:id/members', async (c) => {
    const caller = await requireInstanceAdmin(c, runtime)
    if (caller instanceof Response) return caller

    const group = await groupOf(caller.db, c.req.param('id'))
    if (!group) return c.json({ error: 'no such group' }, 404)

    const body = (await c.req.json().catch(() => null)) as { userId?: unknown } | null
    const userId = typeof body?.userId === 'string' ? body.userId : ''
    const person = await caller.db.get<{ id: string; name: string }>('SELECT id, name FROM users WHERE id = ?1', [userId])
    if (!person) return c.json({ error: 'no such person' }, 404)

    if (!group.active) return c.json({ error: 'this group is inactive; turn it on before adding people' }, 409)

    await caller.db.batch([
      {
        sql: 'INSERT INTO group_members (group_id, user_id, added_by) VALUES (?1, ?2, ?3) ON CONFLICT (group_id, user_id) DO NOTHING',
        params: [group.id, person.id, caller.user.id],
      },
      statement({
        actorId: caller.user.id,
        action: 'group.member',
        targetType: 'group',
        targetId: group.id,
        data: { op: 'add', userId: person.id },
      }),
    ])

    return c.json({ id: group.id, members: [person.id] }, 201)
  })

  routes.delete('/:id/members/:userId', async (c) => {
    const caller = await requireInstanceAdmin(c, runtime)
    if (caller instanceof Response) return caller

    const group = await groupOf(caller.db, c.req.param('id'))
    if (!group) return c.json({ error: 'no such group' }, 404)

    const userId = c.req.param('userId')
    // Leaving the last admin-carrying group must not take the last administrator with it.
    if (group.active === 1 && (await leavesNoAdmin(caller.db, WORKSPACE_ID, { groupId: group.id, userId }))) {
      return c.json({ error: NO_ADMIN }, 409)
    }

    const applied = await commitGuarded(
      caller.db,
      group.active === 1
        ? {
            sql: `UPDATE groups SET id = id WHERE id = ?1 AND (${otherWorkspaceAdminWithoutGroupMember('?2', '?1', '?3')})`,
            params: [group.id, WORKSPACE_ID, userId],
          }
        : { sql: 'UPDATE groups SET id = id WHERE id = ?1', params: [group.id] },
      [
        { sql: 'DELETE FROM group_members WHERE group_id = ?1 AND user_id = ?2', params: [group.id, userId] },
        statement({
          actorId: caller.user.id,
          action: 'group.member',
          targetType: 'group',
          targetId: group.id,
          data: { op: 'remove', userId },
        }),
      ],
    )
    if (!applied) return c.json({ error: NO_ADMIN }, 409)

    return c.body(null, 204)
  })

  /**
   * The role this group carries in a workspace — or none.
   *
   * The one place a group gains authority, and therefore the one place the two limits apply: the
   * role cannot exceed what the assigner holds, and it cannot be the last administrator either.
   */
  routes.put('/:id/role', async (c) => {
    const caller = await requireInstanceAdmin(c, runtime)
    if (caller instanceof Response) return caller

    const group = await groupOf(caller.db, c.req.param('id'))
    if (!group) return c.json({ error: 'no such group' }, 404)

    const body = (await c.req.json().catch(() => null)) as { role?: unknown; workspaceId?: unknown } | null
    const workspaceId = typeof body?.workspaceId === 'string' && body.workspaceId ? body.workspaceId : WORKSPACE_ID
    const role = body?.role === null ? null : ROLES.includes(body?.role as Role) ? (body?.role as Role) : undefined
    if (role === undefined) return c.json({ error: 'role must be viewer, editor, admin or null' }, 400)

    if (role && RANK[role] > RANK[await grantable(caller.db, caller.user.id, caller.instanceRole, workspaceId)]) {
      return c.json({ error: `you cannot grant a role you do not hold here` }, 403)
    }

    const current = await caller.db.get<{ role: string }>(
      'SELECT role FROM group_workspace_roles WHERE group_id = ?1 AND workspace_id = ?2',
      [group.id, workspaceId],
    )

    // Losing an admin grant is the group-level form of the last-administrator rule.
    if (group.active === 1 && current?.role === 'admin' && role !== 'admin') {
      if (await leavesNoAdmin(caller.db, workspaceId, { groupId: group.id })) return c.json({ error: NO_ADMIN }, 409)
    }

    const removesGrant = group.active === 1 && current?.role === 'admin' && role !== 'admin'
    const applied = await commitGuarded(
      caller.db,
      removesGrant
        ? {
            sql: `UPDATE groups SET id = id WHERE id = ?1 AND (${otherWorkspaceAdminWithoutGroup('?2', '?1')})`,
            params: [group.id, workspaceId],
          }
        : { sql: 'UPDATE groups SET id = id WHERE id = ?1', params: [group.id] },
      [
        role
          ? {
              sql: `INSERT INTO group_workspace_roles (group_id, workspace_id, role) VALUES (?1, ?2, ?3)
                    ON CONFLICT (group_id, workspace_id) DO UPDATE SET role = excluded.role`,
              params: [group.id, workspaceId, role],
            }
          : { sql: 'DELETE FROM group_workspace_roles WHERE group_id = ?1 AND workspace_id = ?2', params: [group.id, workspaceId] },
        statement({
          actorId: caller.user.id,
          action: 'group.role',
          targetType: 'group',
          targetId: group.id,
          data: { workspaceId, role },
        }),
      ],
    )
    if (!applied) return c.json({ error: NO_ADMIN }, 409)

    return c.json({ id: group.id, workspaceId, role })
  })

  return routes
}
