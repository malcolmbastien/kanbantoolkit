/**
 * SQL predicates for the administrator-cardinality rules.
 *
 * The roster rules are a pure judgement over a snapshot in `src/domain/roster.ts`. These strings
 * express the same facts against the live tables inside a guarded claim: a transition that would
 * remove an active administrator is allowed only while another one still exists. Expressions are
 * SQL identifiers or bound placeholders supplied by the caller, never user input text.
 */

/** Whether this user is currently an active instance administrator. */
export function isActiveInstanceAdmin(userId: string): string {
  return `EXISTS (
    SELECT 1 FROM instance_members im
      JOIN users iu ON iu.id = im.user_id AND iu.status = 'active'
     WHERE im.user_id = ${userId} AND im.role = 'admin'
  )`
}

/** Whether an active instance administrator other than `userId` exists. */
function otherInstanceAdmin(userId: string): string {
  return `EXISTS (
    SELECT 1 FROM instance_members im
      JOIN users iu ON iu.id = im.user_id AND iu.status = 'active'
     WHERE im.role = 'admin' AND im.user_id <> ${userId}
  )`
}

/** Removing a direct or instance-level admin from this user preserves an active instance admin. */
export function canRemoveInstanceAdmin(userId: string): string {
  return `(NOT ${isActiveInstanceAdmin(userId)} OR ${otherInstanceAdmin(userId)})`
}

function workspaceAdminMembership(userIdExpr: string, workspaceId: string, excludeGroupId?: string): string {
  const notGroup = excludeGroupId ? `AND g.id <> ${excludeGroupId}` : ''
  return `(
    ${userIdExpr} IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM workspace_members wm
       WHERE wm.workspace_id = ${workspaceId} AND wm.user_id = ${userIdExpr} AND wm.role = 'admin'
    )
  ) OR EXISTS (
    SELECT 1 FROM group_members gm
      JOIN groups g ON g.id = gm.group_id AND g.active = 1
      JOIN group_workspace_roles gr ON gr.group_id = g.id
     WHERE gr.workspace_id = ${workspaceId} AND gr.role = 'admin'
       AND gm.user_id = ${userIdExpr} ${notGroup}
  )`
}

/** Whether this user is currently an active workspace administrator, directly or through a group. */
export function isActiveWorkspaceAdmin(workspaceId: string, userId: string): string {
  return `EXISTS (
    SELECT 1 FROM users wu
     WHERE wu.id = ${userId} AND wu.status = 'active'
       AND (${workspaceAdminMembership('wu.id', workspaceId)})
  )`
}

/** Whether an active workspace administrator other than `userId` exists. */
export function otherWorkspaceAdmin(workspaceId: string, exceptUserId: string): string {
  return `EXISTS (
    SELECT 1 FROM users wu
     WHERE wu.status = 'active' AND wu.id <> ${exceptUserId}
       AND (${workspaceAdminMembership('wu.id', workspaceId)})
  )`
}

/** Removing an active workspace administrator from this user preserves another one. */
export function canRemoveWorkspaceAdmin(workspaceId: string, userId: string): string {
  return `(NOT ${isActiveWorkspaceAdmin(workspaceId, userId)} OR ${otherWorkspaceAdmin(workspaceId, userId)})`
}

/** Turning off or deleting a group preserves a workspace admin through a direct seat or another group. */
export function otherWorkspaceAdminWithoutGroup(workspaceId: string, groupId: string): string {
  return `EXISTS (
    SELECT 1 FROM users wu
     WHERE wu.status = 'active'
       AND (${workspaceAdminMembership('wu.id', workspaceId, groupId)})
  )`
}

/** Removing one person from one group preserves an active workspace administrator. */
export function otherWorkspaceAdminWithoutGroupMember(
  workspaceId: string,
  groupId: string,
  userId: string,
): string {
  return `EXISTS (
    SELECT 1 FROM users wu
     WHERE wu.status = 'active'
       AND (
         EXISTS (
           SELECT 1 FROM workspace_members wm
            WHERE wm.workspace_id = ${workspaceId} AND wm.user_id = wu.id AND wm.role = 'admin'
         )
         OR EXISTS (
           SELECT 1 FROM group_members gm
             JOIN groups g ON g.id = gm.group_id AND g.active = 1
             JOIN group_workspace_roles gr ON gr.group_id = g.id
            WHERE gr.workspace_id = ${workspaceId} AND gr.role = 'admin'
              AND gm.user_id = wu.id
              AND NOT (gm.group_id = ${groupId} AND gm.user_id = ${userId})
         )
       )
  )`
}

/** Both user-level invariants for deactivation, erasure or deletion of an account. */
export function canRemoveAdminOnUser(workspaceId: string, userId: string): string {
  return `${canRemoveInstanceAdmin(userId)} AND ${canRemoveWorkspaceAdmin(workspaceId, userId)}`
}

/** A guarded batch fails when no active instance administrator remains. */
export function instanceAdminMissing(): string {
  return `NOT EXISTS (
    SELECT 1 FROM instance_members im
      JOIN users iu ON iu.id = im.user_id AND iu.status = 'active'
     WHERE im.role = 'admin'
  )`
}

/** A guarded batch fails when no active workspace administrator remains. */
export function workspaceAdminMissing(workspaceId: string): string {
  return `NOT EXISTS (
    SELECT 1 FROM users wu
     WHERE wu.status = 'active'
       AND (${workspaceAdminMembership('wu.id', workspaceId)})
  )`
}
