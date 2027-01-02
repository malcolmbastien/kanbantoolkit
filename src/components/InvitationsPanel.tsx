import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Plus, X } from 'lucide-react'
import { ROLES } from '@/domain/roleCatalog'
import { useStore } from '@/store'
import { cn } from '@/lib/utils'
import { useDialogFocus } from '@/lib/useDialogFocus'
import { usePhone } from '@/lib/viewport'
import { RowList, RowListItem } from './RowList'

/**
 * The invitations somebody has sent.
 *
 * A link is made once and shown once. After the dialog closes there is no way back to it — the
 * database keeps only the hash — and the remedy is the resend button, which mints a new link and
 * kills the old one. That is the whole design, and the screen says so rather than letting somebody
 * hunt for a "show link again" that cannot exist.
 *
 * Nothing here needs email: the link is copied and handed over however the administrator likes.
 */

interface Invitation {
  id: string
  email: string
  /** The name the inviter gave, when they gave one. */
  name?: string
  role: string
  invitedBy?: string
  invitedByName?: string
  createdAt: string
  expiresAt: string
  acceptedAt?: string | null
  revokedAt?: string | null
  state: 'valid' | 'used' | 'expired' | 'revoked'
  acceptedName?: string
}

const FIELD =
  'rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400'
const LABEL = 'block text-micro font-semibold uppercase tracking-wide text-slate-500'
const BUTTON = 'rounded-md border border-slate-200 px-2 py-1 text-meta font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40'

/** "in 3 days", "2 hours left" — a date a person has to do arithmetic on is a worse answer. */
function left(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return 'expired'
  const hours = Math.round(ms / 3_600_000)
  if (hours < 48) return `${hours} hour${hours === 1 ? '' : 's'} left`
  const days = Math.round(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} left`
}

const day = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

export function InvitationsPanel() {
  const phone = usePhone()
  const [invites, setInvites] = useState<Invitation[]>([])
  const [state, setState] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [message, setMessage] = useState<string | undefined>()
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [givenName, setGivenName] = useState('')
  const [familyName, setFamilyName] = useState('')
  const [role, setRole] = useState('editor')
  const [days, setDays] = useState('14')
  const [busy, setBusy] = useState(false)
  const [issued, setIssued] = useState<string | undefined>()
  const [copied, setCopied] = useState(false)
  const issuedRef = useRef<HTMLInputElement>(null)
  const createRef = useRef<HTMLDivElement>(null)
  const issuedDialogRef = useRef<HTMLDivElement>(null)
  // Two dialogs, each a place of its own: the form, and the one-time link it produces. The link
  // takes the caret (its whole text selected, ready to copy) because reading it is the point.
  useDialogFocus(createRef, closeForm, creating, 'input')
  useDialogFocus(issuedDialogRef, () => setIssued(undefined), Boolean(issued), 'input')
  const askConfirm = useStore((s) => s.askConfirm)

  const load = useCallback(async () => {
    setError(undefined)
    try {
      const response = await fetch('/api/admin/invites', { headers: { accept: 'application/json' } })
      if (response.status === 401 || response.status === 403) {
        setError('Only an account Admin can see the invitations.')
        return
      }
      if (!response.ok) {
        setError('The invitations could not be read.')
        return
      }
      setInvites(((await response.json()) as { invites: Invitation[] }).invites)
    } catch {
      setError('The server could not be reached.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!issued) return
    issuedRef.current?.focus()
    issuedRef.current?.select()
    const away = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIssued(undefined)
    }
    document.addEventListener('keydown', away)
    return () => document.removeEventListener('keydown', away)
  }, [issued])

  async function send() {
    setBusy(true)
    setError(undefined)
    const name = [givenName.trim(), familyName.trim()].filter(Boolean).join(' ')
    try {
      const response = await fetch('/api/admin/invites', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, name: name || undefined, role, days: Number(days) || 14 }),
      })
      if (!response.ok) {
        // A 409 is the only refusal that exists, and it is about a link already waiting — never
        // about whether the address has an account.
        const body = (await response.json().catch(() => null)) as { error?: string } | null
        setError(body?.error ?? 'The invitation could not be made.')
        return
      }
      const body = (await response.json()) as { url: string }
      setCreating(false)
      setEmail('')
      setGivenName('')
      setFamilyName('')
      setIssued(body.url)
      setCopied(false)
      await load()
    } catch {
      setError('The server could not be reached.')
    } finally {
      setBusy(false)
    }
  }

  async function resend(invite: Invitation) {
    askConfirm({
      title: `Send a new link to ${invite.email}?`,
      body: 'The link you sent before stops working the moment this one exists.',
      confirmLabel: 'New link',
      onConfirm: () => {
        void (async () => {
          const response = await fetch(`/api/admin/invites/${invite.id}/resend`, { method: 'POST' })
          if (!response.ok) return setError('That could not be resent.')
          const body = (await response.json()) as { url: string }
          setIssued(body.url)
          setCopied(false)
          await load()
        })()
      },
    })
  }

  function revoke(invite: Invitation) {
    askConfirm({
      title: `Revoke the invitation to ${invite.email}?`,
      body: 'The link stops working immediately. They will need a new one.',
      confirmLabel: 'Revoke',
      danger: true,
      onConfirm: () => {
        void (async () => {
          const response = await fetch(`/api/admin/invites/${invite.id}`, { method: 'DELETE' })
          if (!response.ok) return setError('That could not be revoked.')
          setMessage(`The invitation to ${invite.email} was revoked.`)
          await load()
        })()
      },
    })
  }

  async function copy() {
    if (!issued) return
    try {
      await navigator.clipboard.writeText(issued)
      setCopied(true)
    } catch {
      setError('The clipboard is not available. Select the link and copy it.')
    }
  }

  function closeForm() {
    setCreating(false)
    setEmail('')
    setGivenName('')
    setFamilyName('')
    setError(undefined)
  }

  const shown = state ? invites.filter((invite) => invite.state === state) : invites
  const count = (value: string) => invites.filter((invite) => invite.state === value).length

  return (
    <section className="mt-6 rounded-xl bg-surface p-4 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-body font-semibold text-slate-900">Invitations</h2>
        <span className="text-meta text-slate-500">
          {count('valid')} pending · {count('used')} accepted
        </span>

        <div className="ml-auto flex items-center gap-1.5">
          <select value={state} onChange={(event) => setState(event.target.value)} aria-label="Filter invitations" className={FIELD}>
            <option value="">All</option>
            <option value="valid">Pending</option>
            <option value="used">Accepted</option>
            <option value="expired">Expired</option>
            <option value="revoked">Revoked</option>
          </select>
          <button onClick={() => setCreating(true)} className="flex items-center gap-1 rounded-md bg-solid-indigo-600 px-2 py-1 text-meta font-medium text-white hover:bg-solid-indigo-500">
            <Plus size={12} /> Invite
          </button>
        </div>
      </div>

      {message && <p className="mt-3 rounded-md bg-emerald-50 px-2 py-1 text-meta text-emerald-800">{message}</p>}
      {error && !creating && <p className="mt-3 rounded-md bg-rose-50 px-2 py-1 text-meta text-rose-800">{error}</p>}

      {shown.length === 0 ? (
        <p className="mt-3 text-meta text-slate-600">
          {state ? 'No invitation is in that state.' : 'Nobody has been invited yet. Make a link and hand it over.'}
        </p>
      ) : phone ? (
        <RowList label="Invitations" className="mt-3">
          {shown.map((invite) => (
            <RowListItem
              key={invite.id}
              className="px-0"
              title={<span className="[overflow-wrap:anywhere]">{invite.email}</span>}
              meta={
                <>
                  <span>{invite.state === 'valid' ? 'pending' : invite.state === 'used' ? 'accepted' : invite.state}</span>
                  <span>{ROLES.find((entry) => entry.id === invite.role)?.label ?? invite.role}</span>
                  <span>{invite.state === 'valid' ? left(invite.expiresAt) : `Expires ${day(invite.expiresAt)}`}</span>
                  {invite.name && <span>{invite.name}</span>}
                  <span>
                    {invite.state === 'used'
                      ? `${invite.acceptedName ?? invite.email}, ${day(invite.acceptedAt)}`
                      : `invited by ${invite.invitedByName ?? 'an administrator'}, ${day(invite.createdAt)}`}
                  </span>
                </>
              }
              actions={
                invite.state === 'valid' && (
                  <>
                    <button onClick={() => resend(invite)} className="tap rounded-md border border-slate-200 px-1 py-0.5 text-micro text-slate-600 hover:text-slate-900">
                      Resend
                    </button>
                    <button onClick={() => revoke(invite)} className="tap rounded-md border border-rose-200 px-1 py-0.5 text-micro text-rose-700 hover:bg-rose-50">
                      Revoke
                    </button>
                  </>
                )
              }
            />
          ))}
        </RowList>
      ) : (
        <table className="mt-3 w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 text-micro uppercase tracking-wide text-slate-500">
              <th className="py-1.5 font-semibold">Address</th>
              <th className="w-24 py-1.5 font-semibold">Role</th>
              <th className="w-24 py-1.5 font-semibold">State</th>
              <th className="w-32 py-1.5 font-semibold">Expires</th>
              <th className="w-36 py-1.5 font-semibold">Who</th>
              <th className="w-24 py-1.5" />
            </tr>
          </thead>
          <tbody>
            {shown.map((invite) => (
              <tr key={invite.id} className="border-b border-slate-100 last:border-0">
                <td className="truncate py-1.5 pr-2 text-slate-800">
                  {invite.name && <span className="block truncate text-micro text-slate-500">{invite.name}</span>}
                  {invite.email}
                </td>
                <td className="py-1.5 text-meta text-slate-700">{ROLES.find((entry) => entry.id === invite.role)?.label ?? invite.role}</td>
                <td className="py-1.5 text-meta text-slate-700">
                  {invite.state === 'valid' ? 'pending' : invite.state === 'used' ? 'accepted' : invite.state}
                </td>
                <td className="py-1.5 text-meta text-slate-600">
                  {invite.state === 'valid' ? left(invite.expiresAt) : day(invite.expiresAt)}
                </td>
                <td className="truncate py-1.5 text-meta text-slate-600">
                  {invite.state === 'used'
                    ? `${invite.acceptedName ?? invite.email}, ${day(invite.acceptedAt)}`
                    : `invited by ${invite.invitedByName ?? 'an administrator'}, ${day(invite.createdAt)}`}
                </td>
                <td className="py-1.5 text-right">
                  {invite.state === 'valid' && (
                    <span className="flex justify-end gap-1">
                      <button onClick={() => resend(invite)} className="rounded-md border border-slate-200 px-1 py-0.5 text-micro text-slate-600 hover:text-slate-900">
                        Resend
                      </button>
                      <button onClick={() => revoke(invite)} className="rounded-md border border-rose-200 px-1 py-0.5 text-micro text-rose-700 hover:bg-rose-50">
                        Revoke
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {creating && (
        <div
          ref={createRef}
          className="fixed inset-0 z-40 grid place-items-center bg-scrim/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Invite somebody"
        >
          <div className="w-full max-w-xl rounded-xl bg-surface p-5 shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-body font-semibold text-slate-900">Invite somebody</h3>
              <button onClick={closeForm} aria-label="Close" className="rounded-md p-1 text-slate-500 hover:bg-slate-100">
                <X size={16} />
              </button>
            </div>

            <label className={cn(LABEL, 'mt-3 block')}>
              Address
              <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="grace@example.com" className={cn(FIELD, 'mt-1 w-full')} />
            </label>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className={LABEL}>
                First name <span className="font-normal normal-case text-slate-400">(optional)</span>
                <input
                  value={givenName}
                  onChange={(event) => setGivenName(event.target.value)}
                  placeholder="Grace"
                  autoComplete="off"
                  className={cn(FIELD, 'mt-1 w-full')}
                />
              </label>
              <label className={LABEL}>
                Last name <span className="font-normal normal-case text-slate-400">(optional)</span>
                <input
                  value={familyName}
                  onChange={(event) => setFamilyName(event.target.value)}
                  placeholder="Hopper"
                  autoComplete="off"
                  className={cn(FIELD, 'mt-1 w-full')}
                />
              </label>
            </div>
            <p className="mt-1 text-micro text-slate-500">
              If you know their name, it becomes their account name when they accept. If they type their
              own on the way in, theirs wins.
            </p>

            <fieldset className="mt-3">
              <legend className={LABEL}>Role</legend>
              <div className="mt-1 space-y-1.5">
                {ROLES.map((entry) => {
                  const picked = role === entry.id
                  return (
                    <label
                      key={entry.id}
                      className={cn(
                        'flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 transition',
                        picked ? 'border-indigo-300 bg-indigo-50/60' : 'border-slate-200 bg-surface hover:border-slate-300',
                      )}
                    >
                      <input
                        type="radio"
                        name="invite-role"
                        value={entry.id}
                        checked={picked}
                        onChange={() => setRole(entry.id)}
                        className="mt-0.5 accent-indigo-600"
                      />
                      <span className="min-w-0">
                        <span className={cn('block text-meta font-semibold', picked ? 'text-indigo-900' : 'text-slate-800')}>
                          {entry.label}
                        </span>
                        <span className="block text-micro text-slate-600">{entry.description}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <label className={cn(LABEL, 'mt-3 block')}>
              Expires in (days)
              <input value={days} onChange={(event) => setDays(event.target.value)} inputMode="numeric" className={cn(FIELD, 'mt-1 w-full')} />
            </label>

            {error && <p className="mt-2 rounded-md bg-rose-50 px-2 py-1 text-meta text-rose-800">{error}</p>}

            <div className="mt-3 flex justify-end gap-2">
              <button onClick={closeForm} className={BUTTON}>
                Cancel
              </button>
              <button
                onClick={() => void send()}
                disabled={busy || !email.includes('@')}
                className="rounded-md bg-solid-slate-900 px-2.5 py-1 text-meta font-medium text-white hover:bg-solid-slate-800 disabled:opacity-50"
              >
                {busy ? 'Making…' : 'Make the link'}
              </button>
            </div>
          </div>
        </div>
      )}

      {issued && (
        <div
          ref={issuedDialogRef}
          className="fixed inset-0 z-40 grid place-items-center bg-scrim/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Invitation created"
        >
          <div className="w-full max-w-md rounded-xl bg-surface p-4 shadow-2xl ring-1 ring-slate-200">
            <h3 className="text-body font-semibold text-slate-900">Here is the link</h3>
            <p className="mt-0.5 text-meta text-slate-600">
              This link is shown once. When this closes it cannot be read again — send a new one if it is lost.
            </p>

            <div className="mt-2 flex gap-1.5">
              <input ref={issuedRef} readOnly value={issued} aria-label="Invitation link" className={cn(FIELD, 'w-full text-micro')} />
              <button onClick={() => void copy()} className="flex shrink-0 items-center gap-1 rounded-md bg-solid-slate-900 px-2 py-1 text-meta font-medium text-white hover:bg-solid-slate-800">
                {copied ? <Check size={12} /> : <Copy size={12} />} Copy
              </button>
            </div>
            {/* Announced for a screen reader, which cannot see the tick. */}
            <p role="status" aria-live="polite" className="mt-1 h-4 text-micro text-emerald-700">
              {copied ? 'Link copied.' : ''}
            </p>

            <div className="mt-2 flex justify-end">
              <button onClick={() => setIssued(undefined)} className={BUTTON}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
