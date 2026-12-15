import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Upload } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { copyToAccount, declineImport, useWorkspaceSync } from '@/lib/workspaceSync'
import { persistedSlice, useStore } from '@/store'

/**
 * Offering to put the browser's workspace on the account.
 *
 * One question, asked where the account is, and only when it has an answer worth giving: a local
 * workspace with boards, an account with none, and no earlier answer from this person. The local
 * copy is never removed — R4 — so accepting is a copy rather than a move.
 */
/** Whether the import notice has anything to say: the phone's More marks itself when it does. */
export function useImportNoticeShown(): boolean {
  const user = useAuth((state) => state.user)
  const offer = useWorkspaceSync((state) => state.offer)
  const error = useWorkspaceSync((state) => state.error)
  return Boolean(user && (offer || error))
}

/**
 * `variant="sheet"` is the same question inside the phone's More, where there is no popover to open:
 * the explanation and both answers are written out in place.
 */
export function ImportNotice({ variant = 'bar' }: { variant?: 'bar' | 'sheet' }) {
  const user = useAuth((state) => state.user)
  const offer = useWorkspaceSync((state) => state.offer)
  const busy = useWorkspaceSync((state) => state.busy)
  const error = useWorkspaceSync((state) => state.error)

  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  // An account that is signed in but not in this instance's workspace is said plainly, and given
  // nothing to press: the workspace is made by the installation (task 163), so there is no second
  // one for a person to create. Being invited by an administrator is the only way into a team.
  if (user && !offer && error) {
    if (variant === 'sheet') {
      return (
        <div role="status" className="mx-3 my-2 flex gap-2.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-2.5 text-slate-700">
          <AlertTriangle size={18} aria-hidden className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-body font-semibold">Not in this workspace</p>
            <p className="mt-0.5 text-meta">{error}</p>
          </div>
        </div>
      )
    }
    return (
      <span
        title={error}
        className="flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-2 py-1 text-meta font-medium text-slate-700"
      >
        <AlertTriangle size={13} /> Not in this workspace
      </span>
    )
  }

  if (!user || !offer) return null

  async function onCopy() {
    if (!user) return
    const copied = await copyToAccount(user.id, persistedSlice(useStore.getState()) as Record<string, unknown>)
    if (copied) setOpen(false)
  }

  if (variant === 'sheet') {
    return (
      <div data-import-notice className="mx-3 my-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-amber-900">
        <p className="flex items-center gap-2 text-body font-semibold">
          <Upload size={16} aria-hidden className="shrink-0" /> This workspace lives in this browser
        </p>
        <p className="mt-1 text-meta">
          Copy it to {user.email} so it is on the server too. The copy here stays, so nothing is lost if anything goes
          wrong.
        </p>
        {error && <p className="mt-2 text-meta text-rose-700">{error}</p>}
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={onCopy}
            disabled={busy}
            className="tap rounded-lg bg-solid-slate-900 px-3 py-1.5 text-meta font-medium text-white hover:bg-solid-slate-800 disabled:opacity-50"
          >
            {busy ? 'Copying…' : 'Copy workspace'}
          </button>
          <button
            type="button"
            onClick={() => declineImport(user.id)}
            className="tap rounded-lg border border-amber-300 px-3 py-1.5 text-meta font-medium text-amber-900 hover:bg-amber-100"
          >
            Not now
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        title="This workspace lives in this browser. Copy it to your account to keep it on the server."
        className="tap flex items-center justify-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-meta font-medium text-amber-800 hover:bg-amber-100"
      >
        <Upload size={13} /> Copy to account
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-72 rounded-lg border border-slate-200 bg-surface p-3 shadow-lg">
          <p className="text-body font-medium text-slate-900">This workspace lives in this browser</p>
          <p className="mt-1 text-meta text-slate-600">
            Copy it to {user.email} so it is on the server too. The copy here stays, so nothing is lost if
            anything goes wrong.
          </p>

          {error && <p className="mt-2 text-meta text-rose-700">{error}</p>}

          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={onCopy}
              disabled={busy}
              className="tap rounded-md bg-solid-slate-900 px-2.5 py-1 text-meta font-medium text-white hover:bg-solid-slate-800 disabled:opacity-50"
            >
              {busy ? 'Copying…' : 'Copy workspace'}
            </button>
            <button
              onClick={() => {
                declineImport(user.id)
                setOpen(false)
              }}
              className="tap rounded-md border border-slate-200 px-2.5 py-1 text-meta font-medium text-slate-600 hover:text-slate-900"
            >
              Not now
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
