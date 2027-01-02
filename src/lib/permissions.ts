import { can, canOnBoard, isBoardAction, type AccountRole, type Action, type BoardRole } from '@/domain/roles'
import { useAuth } from './auth'
import { useStore } from '@/store'

/**
 * Whether the person at this browser may do a thing — the interface's half of the matrix.
 *
 * `src/domain/roles.ts` is the decision: the server asks it on every request, and a control that
 * disagrees with it is a lie in one direction or the other. This module is the courtesy the matrix
 * promises — the interface hides or disables what the role cannot do.
 *
 * **A browser with no account is not a Board Reader.** The static build is a workspace the person
 * owns in `localStorage`: there is no server, no role, and nothing to enforce, so it stays editable.
 * Roles only exist where somebody signed in.
 */
export function may(role: string | undefined, action: Action, boardRole?: BoardRole): boolean {
  if (!role) return true
  if (boardRole !== undefined && isBoardAction(action)) {
    return canOnBoard(role as AccountRole, boardRole, action)
  }
  return can(role, action)
}

/**
 * The same question, for a component: it re-renders when the account, its role or the current
 * board's role changes.
 *
 * On an instance, an account whose role this page has not read yet is a **Board Reader** until it
 * has: `may` answers yes to everything when it knows nothing, which is right for the static demo —
 * where there are no roles at all — and wrong for a deployment, where "we do not know yet" must not
 * be handed controls a Board Reader is refused.
 */
export function useMay(): (action: Action) => boolean {
  const role = useAuth((state) => state.user?.role)
  const instance = useAuth((state) => state.instance)
  const boardId = useStore((state) => state.boardId)
  const boardRoles = useStore((state) => state.boardRoles)
  const boardRole = boardRoles && boardRoles[boardId] ? boardRoles[boardId] : undefined
  return (action) => may(instance && !role ? 'viewer' : (role as AccountRole | undefined), action, boardRole)
}
