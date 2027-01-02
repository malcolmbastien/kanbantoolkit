/**
 * Who may do what.
 *
 * Two layers, one decision each:
 *
 * - **Account role** — workspace-wide baseline: `admin`, `editor` (shown as **Board Creator**), or
 *   `viewer` (shown as **Board Reader**). It says whether somebody administers the account and
 *   whether they may create boards, and sets the default board role on a workspace-visible board.
 * - **Board role** — configured per board: `reader`, `user`, `manager` or `admin`. Absence (or an
 *   explicit `none` override) means no access. Account admins are implicitly board administrators.
 *
 * The server asks these functions on every request, and the interface asks them to hide or disable
 * controls — hiding a button is never the permission check.
 */

/** The account-wide roles, as the wire spells them. Labels live in `ROLES`. */
export type Role = 'viewer' | 'editor' | 'admin'
export type AccountRole = Role

/** A person's role on one board. No row (or `none`) means No Access. */
export type BoardRole = 'reader' | 'user' | 'manager' | 'admin'
export type BoardRoleGrant = BoardRole | 'none'
export type BoardAccessMode = 'workspace' | 'private'

/**
 * Every distinct thing a person may do.
 *
 * Account actions are workspace-wide; board actions are judged against the board role for the
 * board being read or changed.
 */
export type Action =
  | 'board.read'
  | 'board.search'
  | 'board.create'
  | 'board.design'
  | 'board.settings'
  | 'board.delete'
  | 'board.access'
  | 'item.read'
  | 'item.write'
  | 'item.move'
  | 'item.comment'
  | 'item.attribute'
  | 'item.delete'
  | 'objective.write'
  | 'people.read'
  | 'template.manage'
  | 'workspace.settings'
  | 'workspace.members'
  | 'workspace.share'
  | 'workspace.import'
  | 'workspace.restore'
  | 'workspace.delete'

export const ACTIONS: readonly Action[] = [
  'board.read',
  'board.search',
  'board.create',
  'board.design',
  'board.settings',
  'board.delete',
  'board.access',
  'item.read',
  'item.write',
  'item.move',
  'item.comment',
  'item.attribute',
  'item.delete',
  'objective.write',
  'people.read',
  'template.manage',
  'workspace.settings',
  'workspace.members',
  'workspace.share',
  'workspace.import',
  'workspace.restore',
  'workspace.delete',
]

/** The actions judged against the board role rather than only the account role. */
export const BOARD_ACTIONS: ReadonlySet<Action> = new Set<Action>([
  'board.read',
  'board.search',
  'board.design',
  'board.settings',
  'board.delete',
  'board.access',
  'item.read',
  'item.write',
  'item.move',
  'item.comment',
  'item.attribute',
  'item.delete',
])

export const isBoardAction = (action: Action): boolean => BOARD_ACTIONS.has(action)

/**
 * Account actions, by role. Board actions are handled by `canBoard` below; `can` composes them
 * through the account role's default board role for callers that only have a workspace role.
 */
const ACCOUNT_MATRIX: Record<AccountRole, Partial<Record<Action, boolean>>> = {
  viewer: {
    'board.create': false,
    'objective.write': false,
    'people.read': true,
    'template.manage': false,
    'workspace.settings': false,
    'workspace.members': false,
    'workspace.share': false,
    'workspace.import': false,
    'workspace.restore': false,
    'workspace.delete': false,
  },
  editor: {
    'board.create': true,
    'objective.write': false,
    'people.read': true,
    'template.manage': false,
    'workspace.settings': false,
    'workspace.members': false,
    'workspace.share': false,
    'workspace.import': false,
    'workspace.restore': false,
    'workspace.delete': false,
  },
  admin: {
    'board.create': true,
    'objective.write': true,
    'people.read': true,
    'template.manage': true,
    'workspace.settings': true,
    'workspace.members': true,
    'workspace.share': true,
    'workspace.import': true,
    'workspace.restore': true,
    'workspace.delete': true,
  },
}

type BoardAction = Extract<
  Action,
  'board.read' | 'board.search' | 'board.design' | 'board.settings' | 'board.delete' | 'board.access' | 'item.read' | 'item.write' | 'item.move' | 'item.comment' | 'item.attribute' | 'item.delete'
>

const BOARD_MATRIX: Record<BoardRole, Record<BoardAction, boolean>> = {
  reader: {
    'board.read': true,
    'board.search': true,
    'board.design': false,
    'board.settings': false,
    'board.delete': false,
    'board.access': false,
    'item.read': true,
    'item.write': false,
    'item.move': false,
    'item.comment': false,
    'item.attribute': false,
    'item.delete': false,
  },
  user: {
    'board.read': true,
    'board.search': true,
    'board.design': false,
    'board.settings': false,
    'board.delete': false,
    'board.access': false,
    'item.read': true,
    'item.write': true,
    'item.move': true,
    'item.comment': true,
    'item.attribute': true,
    'item.delete': false,
  },
  manager: {
    'board.read': true,
    'board.search': true,
    'board.design': true,
    'board.settings': true,
    'board.delete': false,
    'board.access': false,
    'item.read': true,
    'item.write': true,
    'item.move': true,
    'item.comment': true,
    'item.attribute': true,
    'item.delete': false,
  },
  admin: {
    'board.read': true,
    'board.search': true,
    'board.design': true,
    'board.settings': true,
    'board.delete': true,
    'board.access': true,
    'item.read': true,
    'item.write': true,
    'item.move': true,
    'item.comment': true,
    'item.attribute': true,
    'item.delete': true,
  },
}

/** The board role an account role receives by default on a workspace-visible board. */
export function defaultBoardRole(role: AccountRole): BoardRole {
  if (role === 'admin') return 'admin'
  if (role === 'editor') return 'user'
  return 'reader'
}

/**
 * The board role a person actually has on a board, or `undefined` for No Access.
 *
 * A Board Reader account can never rise above Reader; a Board Creator may hold any board role.
 * Account admins are board admins everywhere, so a private board can always be recovered.
 */
export function boardRoleFor(
  accountRole: AccountRole,
  mode: BoardAccessMode,
  override?: BoardRoleGrant,
): BoardRole | undefined {
  if (accountRole === 'admin') return 'admin'
  if (mode === 'private') {
    if (!override || override === 'none') return undefined
    if (accountRole === 'viewer') return override === 'reader' ? 'reader' : undefined
    return override
  }
  if (override === 'none') return undefined
  const role = override ?? defaultBoardRole(accountRole)
  return accountRole === 'viewer' ? 'reader' : role
}

/** Whether one board role may do a board action. */
export function canBoard(role: string, action: Action): boolean {
  const row = BOARD_MATRIX[role as BoardRole] as Record<string, boolean> | undefined
  if (!row || !isBoardAction(action)) return false
  return Boolean(row[action])
}

export { ROLES, BOARD_ROLES } from './roleCatalog'

/**
 * The one decision for a workspace role with no board context: account actions use the account
 * matrix, board actions use that role's default board role. Board-scoped code asks
 * `canOnBoard`/`canBoard` with the role resolved for the board instead.
 */
export function can(role: string, action: Action): boolean {
  if (!role || !isAccountRole(role)) return false
  if (!isBoardAction(action)) {
    const row = ACCOUNT_MATRIX[role as AccountRole]
    return Boolean(row?.[action])
  }
  const boardRole = defaultBoardRole(role as AccountRole)
  if (!boardRole) return false
  return canBoard(boardRole, action)
}

/** Whether an account role and a resolved board role may do an action on that board. */
export function canOnBoard(accountRole: AccountRole, boardRole: BoardRole | undefined, action: Action): boolean {
  if (!isAccountRole(accountRole)) return false
  if (!isBoardAction(action)) return can(accountRole, action)
  if (!boardRole) return false
  return canBoard(boardRole, action)
}

export function isAccountRole(value: unknown): value is AccountRole {
  return value === 'viewer' || value === 'editor' || value === 'admin'
}

export function isBoardRole(value: unknown): value is BoardRole {
  return value === 'reader' || value === 'user' || value === 'manager' || value === 'admin'
}

export function isBoardRoleGrant(value: unknown): value is BoardRoleGrant {
  return value === 'none' || isBoardRole(value)
}
