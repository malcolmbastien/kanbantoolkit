import type { BoardRole, Role } from './roles'

/** What the interface calls each account role, and what an invitation says about it. */
export const ROLES: ReadonlyArray<{ id: Role; label: string; description: string }> = [
  {
    id: 'viewer',
    label: 'Board Reader',
    description: 'Read-only: can view boards they have access to and follow updates, but cannot edit or comment.',
  },
  {
    id: 'editor',
    label: 'Board Creator',
    description: 'Can create boards and manage boards they create, and work where they hold a board role.',
  },
  {
    id: 'admin',
    label: 'Admin',
    description: 'Runs the account: people, settings, every board and its access.',
  },
]

/** The four grantable board roles and their plain-language place in the board matrix. */
export const BOARD_ROLES: ReadonlyArray<{ id: BoardRole; label: string; description: string }> = [
  { id: 'reader', label: 'Reader', description: 'View the board, its cards and updates. Read only.' },
  { id: 'user', label: 'User', description: 'View, create, edit, move and comment on cards.' },
  { id: 'manager', label: 'Manager', description: 'User plus change the layout, flows and WIP limits.' },
  { id: 'admin', label: 'Administrator', description: 'Manager plus manage board users, settings and the board itself.' },
]
