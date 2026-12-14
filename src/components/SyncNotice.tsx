import { AlertTriangle, CloudOff, type LucideIcon } from 'lucide-react'
import { useSync } from '@/lib/sync'
import { cn } from '@/lib/utils'

interface Notice {
  icon: LucideIcon
  /** The few words the bar shows. */
  words: string
  /** The sentence that says what happened and what it means. */
  detail: string
  tone: 'amber' | 'slate'
}

/**
 * What to say about saving, if anything — one answer for the wide bar's chip and the phone's More.
 */
export function useSyncNotice(): Notice | null {
  const byCard = useSync((state) => state.refusals)
  const unreachable = useSync((state) => state.unreachable)
  const waiting = useSync((state) => state.waiting)
  const overflow = useSync((state) => state.overflow)
  const refusals = Object.values(byCard)

  // A refusal is the loudest thing here: it is an edit somebody made that did not land.
  if (refusals.length) {
    const latest = refusals[refusals.length - 1]
    const count = refusals.length === 1 ? '1 change' : `${refusals.length} changes`
    return {
      icon: AlertTriangle,
      words: `${count} refused`,
      detail: `${latest.title} was changed elsewhere, so this edit was not applied. The card shows the newer version.`,
      tone: 'amber',
    }
  }

  if (overflow) {
    return {
      icon: AlertTriangle,
      words: 'Not saved',
      detail: 'Too many changes are waiting for a connection. This change was not held; it is still in this browser.',
      tone: 'amber',
    }
  }

  if (unreachable || waiting) {
    return {
      icon: CloudOff,
      words: waiting ? `${waiting} waiting` : 'Not saving',
      detail: 'The server could not be reached. These changes are held here and will be sent in order when it is back.',
      tone: 'slate',
    }
  }

  return null
}

const TONE = {
  amber: 'border-amber-300 bg-amber-50 text-amber-800',
  slate: 'border-slate-300 bg-slate-50 text-slate-700',
}

/**
 * Saying that a change did not land.
 *
 * A refusal is not a failure of the app: someone else moved the card first, the server said so, and
 * the card now shows their version. What must not happen is that the edit quietly disappears, so it
 * is named here until a later write for that card succeeds. Nothing is retried and nothing is
 * merged — the words are kept for task 121, which is where a person decides what to do with them.
 *
 * The bar shows the words and keeps the sentence for the pointer's tooltip; `variant="sheet"` is the
 * phone's More, where nothing hovers, so the sentence is written out under the words.
 */
export function SyncNotice({ variant = 'bar' }: { variant?: 'bar' | 'sheet' }) {
  const notice = useSyncNotice()
  if (!notice) return null
  const Icon = notice.icon

  if (variant === 'sheet') {
    return (
      <div role="status" data-sync-notice className={cn('mx-3 my-2 flex gap-2.5 rounded-lg border px-3 py-2.5', TONE[notice.tone])}>
        <Icon size={18} aria-hidden className="mt-0.5 shrink-0" />
        <div className="min-w-0">
          <p className="text-body font-semibold">{notice.words}</p>
          <p className="mt-0.5 text-meta">{notice.detail}</p>
        </div>
      </div>
    )
  }

  return (
    <span title={notice.detail} className={cn('flex items-center gap-1 rounded-md border px-2 py-1 text-meta font-medium', TONE[notice.tone])}>
      <Icon size={13} /> {notice.words}
    </span>
  )
}
