import { useEffect, useState } from 'react'
import { BOARD_ROLES, ROLES } from '@/domain/roleCatalog'
import type { BoardAccessMode, BoardRoleGrant } from '@/domain/roles'
import { useAuth } from '@/lib/auth'
import { reflectAccount } from '@/lib/workspaceSync'
import { useStore } from '@/store'
import { cn } from '@/lib/utils'

interface MemberEntry {
  userId: string
  name: string
  email: string
  accountRole: string
  role: BoardRoleGrant
  explicit: boolean
}

const FIELD =
  'rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta text-slate-800 outline-none focus:border-indigo-400 disabled:opacity-40'
const BUTTON =
  'rounded-md border border-slate-200 px-2.5 py-1 text-meta font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40'

const accountLabel = (role: string) => ROLES.find((entry) => entry.id === role)?.label ?? role
const boardRoleLabel = (role: BoardRoleGrant) =>
  role === 'none' ? 'No Access' : (BOARD_ROLES.find((entry) => entry.id === role)?.label ?? role)
const defaultBoardRoleFor = (accountRole: string): BoardRoleGrant =>
  accountRole === 'admin' ? 'admin' : accountRole === 'editor' ? 'user' : 'reader'

/** Options a person's account role permits on a board. */
function choicesFor(accountRole: string): BoardRoleGrant[] {
  if (accountRole === 'admin') return ['admin']
  if (accountRole === 'viewer') return ['none', 'reader']
  return ['none', 'reader', 'user', 'manager', 'admin']
}

/**
 * Board-level access: whether every workspace member sees the board or only named people, and each
 * person's role here (No Access, Reader, User, Manager or Administrator). Only an account Admin or
 * the board's Administrator sees this panel; the server refuses everyone else.
 */
export function BoardAccessPanel({ boardId }: { boardId: string }) {
  const me = useAuth((state) => state.user)
  const setBoardRoles = useStore((state) => state.setBoardRoles)
  const [mode, setMode] = useState<BoardAccessMode>('workspace')
  const [members, setMembers] = useState<MemberEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | undefined>()
  const [message, setMessage] = useState<string | undefined>()

  useEffect(() => {
    let live = true
    setLoading(true)
    setError(undefined)
    setMessage(undefined)
    void fetch(`/api/workspace/boards/${encodeURIComponent(boardId)}/access`, {
      headers: { accept: 'application/json' },
    })
      .then(async (response) => {
        if (!live) return
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as { error?: string } | null
          setError(body?.error ?? 'Board access could not be read.')
          return
        }
        const body = (await response.json()) as { accessMode: BoardAccessMode; members: MemberEntry[] }
        setMode(body.accessMode === 'private' ? 'private' : 'workspace')
        setMembers(body.members)
      })
      .catch(() => {
        if (live) setError('The server could not be reached.')
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [boardId])

  function chooseRole(userId: string, role: BoardRoleGrant) {
    setMessage(undefined)
    setMembers((current) => current.map((member) => (member.userId === userId ? { ...member, role } : member)))
  }

  async function save() {
    setBusy(true)
    setError(undefined)
    setMessage(undefined)
    try {
      const response = await fetch(`/api/workspace/boards/${encodeURIComponent(boardId)}/access`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          accessMode: mode,
          members: members.map((member) => ({ userId: member.userId, role: member.role })),
        }),
      })
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null
        setError(body?.error ?? 'That access change could not be saved.')
        return
      }
      const body = (await response.json()) as { accessMode: BoardAccessMode; members: MemberEntry[] }
      setMode(body.accessMode === 'private' ? 'private' : 'workspace')
      setMembers(body.members)
      // Refresh the caller's board roles without closing the dialog. Only when the change removed
      // the caller's own access to this board do we adopt the freshly scoped workspace.
      try {
        const workspace = await fetch('/api/workspace', { headers: { accept: 'application/json' } })
        if (workspace.ok) {
          const payload = (await workspace.json()) as {
            boardRoles?: Record<string, string>
            boards?: Array<{ id: string }>
          }
          if (payload.boardRoles) setBoardRoles(payload.boardRoles as never)
          const stillVisible = !Array.isArray(payload.boards) || payload.boards.some((entry) => entry.id === boardId)
          if (!stillVisible && me) await reflectAccount(me.id)
        }
      } catch {
        // The access change itself landed; the next workspace load will refresh the roles.
      }
      setMessage('Board access saved.')
    } catch {
      setError('The server could not be reached.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <p className="text-meta text-slate-600">Loading board access…</p>

  return (
    <div data-board-access className="space-y-4">
      <div>
        <label className={cn('mb-1 block text-meta font-bold uppercase tracking-wide text-slate-600')} htmlFor="board-access-mode">
          Board visibility
        </label>
        <select
          id="board-access-mode"
          data-board-access-mode
          value={mode}
          onChange={(event) => {
            setMessage(undefined)
            const next = event.target.value === 'private' ? 'private' : 'workspace'
            setMode(next)
            // Switching to private keeps only explicit board members; switching back restores the
            // account-role defaults for people who had no explicit grant.
            setMembers((current) =>
              current.map((member) => {
                if (member.accountRole === 'admin') return member
                if (next === 'private') return { ...member, role: member.explicit ? member.role : 'none' }
                return { ...member, role: member.explicit ? member.role : defaultBoardRoleFor(member.accountRole) }
              }),
            )
          }}
          className={cn(FIELD, 'w-full max-w-xs')}
        >
          <option value="workspace">Workspace — every member can open it</option>
          <option value="private">Private — only people listed below can open it</option>
        </select>
        <p className="mt-1 text-meta text-slate-600">
          {mode === 'private'
            ? 'Only named members and account Admins can see this board and its cards.'
            : 'Members open the board with the default role for their account; adjust anyone below.'}
        </p>
      </div>

      <div>
        <p className="mb-1 text-meta font-bold uppercase tracking-wide text-slate-600">Board users</p>
        <div className="overflow-hidden rounded-md border border-slate-200">
          <table className="w-full text-left text-meta">
            <thead className="bg-slate-50 text-micro uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-2 py-1.5 font-semibold">Person</th>
                <th className="px-2 py-1.5 font-semibold">Account role</th>
                <th className="px-2 py-1.5 font-semibold">Board role</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const options = choicesFor(member.accountRole)
                const fixed = member.accountRole === 'admin' || options.length <= 1
                return (
                  <tr key={member.userId} data-board-member={member.userId} className="border-t border-slate-100 align-middle">
                    <td className="px-2 py-1.5">
                      <div className="font-medium text-slate-800">
                        {member.name}
                        {me?.id === member.userId && <span className="ml-1 text-micro text-indigo-700">you</span>}
                      </div>
                      <div className="text-micro text-slate-500">{member.email}</div>
                    </td>
                    <td className="px-2 py-1.5 text-slate-600">{accountLabel(member.accountRole)}</td>
                    <td className="px-2 py-1.5">
                      <select
                        aria-label={`${member.name} board role`}
                        value={member.role}
                        disabled={fixed}
                        onChange={(event) => chooseRole(member.userId, event.target.value as BoardRoleGrant)}
                        className={cn(FIELD, 'w-full max-w-[11rem]')}
                      >
                        {options.map((role) => (
                          <option key={role} value={role}>
                            {boardRoleLabel(role)}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-meta text-slate-600">
          Readers can view only. Users can create, edit, move and comment on cards. Managers also change layout and WIP limits.
          Administrators also manage board users and settings.
        </p>
      </div>

      {error && <p className="text-meta text-rose-700">{error}</p>}
      {message && <p className="text-meta text-emerald-700">{message}</p>}

      <div className="flex justify-end">
        <button type="button" data-board-access-save onClick={() => void save()} disabled={busy} className={cn(BUTTON, 'bg-solid-indigo-600 text-white hover:bg-solid-indigo-700')}>
          {busy ? 'Saving…' : 'Save access'}
        </button>
      </div>
    </div>
  )
}
