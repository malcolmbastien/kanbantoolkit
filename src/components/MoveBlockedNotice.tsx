import { ClipboardCheck, TriangleAlert, X } from 'lucide-react'
import { useStore } from '@/store'
import { cn } from '@/lib/utils'

/**
 * Why a card did not move when its cell's exit criteria are still open.
 *
 * A drop that springs back with no visible sentence looks like a broken board. This notice sits
 * above the board's lower edge — above the bulk bar when a selection is active — names the card
 * and the cell, lists the unticked criteria (the same words as the cell settings) and offers the
 * one card straight to its drawer, where the checklist can be ticked. The sr-only Announcer speaks
 * the same refusal; this is the sighted reader's answer.
 */
export function MoveBlockedNotice() {
  const notice = useStore((s) => s.moveBlocked)
  const multi = useStore((s) => s.multiSelect.length > 0)
  const dismiss = useStore((s) => s.dismissMoveBlocked)
  const openItem = useStore((s) => s.openItem)
  if (!notice) return null

  const shown = notice.criteria.slice(0, 2)
  const more = notice.criteria.length - shown.length
  const allCriteria = notice.criteria.join(', ')

  return (
    <div
      data-move-blocked
      data-move-blocked-id={notice.id}
      role="region"
      aria-label="Move blocked"
      className={cn(
        'fixed left-[calc(0.5rem+var(--safe-left))] right-[calc(0.5rem+var(--safe-right))] z-40 mx-auto flex max-w-[32rem] items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-meta text-amber-900 shadow-2xl',
        multi ? 'bottom-[calc(4.5rem+var(--bottom-chrome))]' : 'bottom-[calc(0.75rem+var(--bottom-chrome))]',
      )}
    >
      <TriangleAlert size={16} aria-hidden className="mt-0.5 shrink-0 text-amber-700" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug text-amber-950">{notice.headline}</p>
        <p className="mt-0.5 leading-snug">{notice.message}</p>
        {shown.length > 0 && (
          <p data-move-blocked-criteria title={allCriteria} className="mt-1 line-clamp-2 break-words leading-snug">
            <span className="font-semibold">Still unticked:</span>{' '}
            {shown.map((text, index) => (
              <span key={`${index}-${text}`}>
                {index > 0 ? ', ' : ''}“{text}”
              </span>
            ))}
            {more > 0 ? ` and ${more} more` : ''}
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {notice.itemId && (
            <button
              type="button"
              onClick={() => {
                const itemId = notice.itemId
                dismiss()
                if (itemId) openItem(itemId)
              }}
              className="tap flex items-center gap-1.5 rounded-md border border-amber-300 bg-surface px-2 py-1 text-micro font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              <ClipboardCheck size={12} aria-hidden /> Review exit criteria
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            className="tap rounded-md px-1.5 py-1 text-micro font-medium text-amber-800 transition hover:bg-amber-100"
          >
            Dismiss
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={dismiss}
        title="Dismiss"
        aria-label="Dismiss move blocked notice"
        className="tap -mr-1 -mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-md text-amber-800 transition hover:bg-amber-100"
      >
        <X size={13} aria-hidden />
      </button>
    </div>
  )
}
