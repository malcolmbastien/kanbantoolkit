import { useId, useMemo, useRef, useState } from 'react'
import { Link2, Search, X } from 'lucide-react'
import { useDialogFocus } from '@/lib/useDialogFocus'

export interface DependencyCandidate {
  id: string
  title: string
  boardName?: string
  typeName?: string
}

/**
 * The timeline's keyboard and touch door for adding a dependency. It lists only the items
 * `canDepend` accepts for the source bar, searches by title, board or type, and closes on Escape,
 * the close button or a pick — the same write the drag handle makes, without requiring a drag.
 */
export function TimelineDependencyPicker({
  sourceTitle,
  candidates,
  onPick,
  onClose,
}: {
  sourceTitle: string
  candidates: DependencyCandidate[]
  onPick: (id: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const headingId = useId()
  useDialogFocus(panel, onClose, true)
  const needle = query.trim().toLowerCase()
  const rows = useMemo(
    () =>
      candidates.filter(
        (candidate) =>
          !needle ||
          candidate.title.toLowerCase().includes(needle) ||
          (candidate.boardName ?? '').toLowerCase().includes(needle) ||
          (candidate.typeName ?? '').toLowerCase().includes(needle),
      ),
    [candidates, needle],
  )

  return (
    <div
      ref={panel}
      data-timeline-link-picker
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      className="fixed inset-x-2 bottom-2 z-50 flex max-h-[85dvh] flex-col overflow-hidden rounded-xl border border-slate-300 bg-surface shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
    >
      <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5">
        <Link2 size={15} className="shrink-0 text-indigo-600" aria-hidden />
        <h2 id={headingId} className="min-w-0 flex-1 truncate text-title font-semibold text-slate-900">
          Link “{sourceTitle}” to…
        </h2>
        <button
          type="button"
          aria-label="Close dependency picker"
          onClick={onClose}
          className="tap grid place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <X size={16} aria-hidden />
        </button>
      </div>
      <div className="border-b border-slate-100 px-3 py-2">
        <div className="relative">
          <Search size={13} aria-hidden className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            autoFocus
            data-timeline-link-search
            aria-label="Search items to wait on this one"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title, board or type…"
            className="tap w-full rounded-md border border-slate-200 bg-surface py-1 pl-7 pr-2 text-base text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200 sm:text-meta"
          />
        </div>
        <p className="mt-1 text-micro text-slate-500">
          Choose the item that waits for “{sourceTitle}”. Only valid dependencies are listed.
        </p>
      </div>
      <div role="listbox" aria-label="Items that can wait on this one" className="min-h-0 flex-1 overflow-y-auto py-1">
        {rows.length === 0 ? (
          <p className="px-3 py-4 text-center text-meta text-slate-500">
            {candidates.length === 0 ? 'Nothing can wait on this item.' : 'No matching item.'}
          </p>
        ) : (
          rows.map((candidate) => (
            <button
              key={candidate.id}
              type="button"
              role="option"
              aria-selected={false}
              data-timeline-link-candidate={candidate.id}
              onClick={() => onPick(candidate.id)}
              className="tap flex w-full min-w-0 items-center gap-2 px-3 py-1.5 text-left text-meta text-slate-800 transition hover:bg-indigo-50 focus-visible:bg-indigo-50 focus-visible:outline-none"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{candidate.title}</span>
                {(candidate.boardName || candidate.typeName) && (
                  <span className="block truncate text-micro text-slate-500">
                    {[candidate.boardName, candidate.typeName].filter(Boolean).join(' · ')}
                  </span>
                )}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
