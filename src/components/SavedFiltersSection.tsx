import { useEffect, useRef, useState } from 'react'
import { Check, Link2, Plus, RefreshCw, Trash2 } from 'lucide-react'
import type { SavedFilter } from '@/domain/filters'
import { cn } from '@/lib/utils'

/**
 * A board's saved views, shared by the Card filters drawer and the board Search view so both
 * surfaces read the same entries, mark the active one the same way, share the same snapshot link
 * and confirm deletion in the same words.
 */
export function SavedFiltersSection({
  saved,
  counts,
  activeId,
  onApply,
  onUpdate,
  onRemove,
  shareUrl,
  name,
  onName,
  onSave,
  canSave,
  canStartSave,
  canUpdate,
}: {
  saved: SavedFilter[]
  /** Matching-item count for each saved set, keyed by its id. */
  counts?: Readonly<Record<string, number>>
  /** The saved set that matches what is currently active, if any. */
  activeId?: string
  onApply: (id: string) => void
  onUpdate: (id: string) => void
  onRemove: (id: string) => void
  /** A self-contained link for one saved view, or for the live view when no entry is given. */
  shareUrl: (saved?: SavedFilter) => string
  name: string
  onName: (n: string) => void
  onSave: () => void
  canSave: boolean
  /** Whether there is at least one active filter to save or update. */
  canStartSave: boolean
  canUpdate: boolean
}) {
  const [naming, setNaming] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [copyError, setCopyError] = useState<string | undefined>(undefined)
  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (naming) inputRef.current?.focus()
  }, [naming])

  useEffect(() => {
    if (!canStartSave) setNaming(false)
  }, [canStartSave])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const cancel = () => {
    setNaming(false)
    onName('')
  }

  const save = () => {
    if (!canSave) return
    onSave()
    setNaming(false)
  }

  const copyLink = async (key: string, url: string) => {
    setCopyError(undefined)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(key)
      window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 1800)
    } catch {
      setCopied(null)
      setCopyError('The clipboard is not available. Open the board in the view and copy its address.')
    }
  }

  return (
    <section data-saved-views-section>
      <div className="mb-1.5 text-meta font-semibold uppercase tracking-wide text-slate-600">Saved views</div>
      {saved.length === 0 ? (
        <p className="text-micro text-slate-600">Nothing saved yet.</p>
      ) : (
        <div className="space-y-1">
          {saved.map((s) => {
            const active = s.id === activeId
            const count = counts?.[s.id]
            const key = `saved:${s.id}`
            const copiedThis = copied === key
            return (
              <div
                key={s.id}
                data-saved-filter={s.id}
                data-saved-filter-active={active ? '' : undefined}
                className={cn(
                  'flex items-center gap-1 rounded-md border px-2 py-1 pointer-coarse:py-0 pointer-coarse:pr-0',
                  active ? 'border-indigo-300 bg-indigo-50 ring-1 ring-indigo-200/70' : 'border-slate-200 bg-surface',
                )}
              >
                <button
                  type="button"
                  onClick={() => onApply(s.id)}
                  className={cn(
                    'flex min-w-0 flex-1 items-center gap-1.5 text-left pointer-coarse:min-h-11',
                    active ? 'font-semibold text-indigo-800' : 'text-slate-700',
                  )}
                  title={`Apply the ${s.name} view`}
                >
                  {active && (
                    <span aria-hidden className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-solid-indigo-600 text-white">
                      <Check size={10} aria-hidden />
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                </button>
                {!s.boardId && (
                  <span
                    className="shrink-0 rounded-md bg-slate-100 px-1 text-micro text-slate-600"
                    title="Saved before views were per board, so it shows on every board"
                  >
                    shared
                  </span>
                )}
                {active && (
                  <span
                    data-saved-filter-active-label
                    className="shrink-0 rounded-full bg-indigo-100 px-1.5 py-px text-micro font-semibold text-indigo-800 ring-1 ring-indigo-200"
                  >
                    Active
                  </span>
                )}
                {count !== undefined && (
                  <span
                    data-saved-filter-count={count}
                    className={cn(
                      'shrink-0 rounded-full px-1.5 py-px text-micro font-medium tabular-nums',
                      active ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600',
                    )}
                    title={`${count} matching ${count === 1 ? 'item' : 'items'}`}
                  >
                    {count}
                    <span className="sr-only"> {count === 1 ? 'item' : 'items'}</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void copyLink(key, shareUrl(s))}
                  data-saved-view-share={s.id}
                  className={cn(
                    'tap flex shrink-0 items-center justify-center rounded-md p-1 transition',
                    copiedThis
                      ? 'text-emerald-700'
                      : 'text-slate-400 hover:bg-indigo-50 hover:text-indigo-700',
                  )}
                  title={`Copy a link to the saved view “${s.name}”`}
                  aria-label={`Copy link to saved view ${s.name}`}
                >
                  {copiedThis ? <Check size={12} aria-hidden /> : <Link2 size={12} aria-hidden />}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate(s.id)}
                  disabled={!canUpdate}
                  className="tap flex shrink-0 items-center justify-center rounded-md p-1 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-700 disabled:pointer-events-none disabled:opacity-40"
                  title={
                    canUpdate
                      ? `Replace “${s.name}” with the current filters and board view`
                      : 'Apply a filter first to update this saved view'
                  }
                  aria-label={`Update saved view ${s.name}`}
                >
                  <RefreshCw size={12} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(s.id)}
                  className="tap flex shrink-0 items-center justify-center rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  title={`Delete the saved view “${s.name}”`}
                  aria-label={`Delete saved view ${s.name}`}
                >
                  <Trash2 size={12} aria-hidden />
                </button>
              </div>
            )
          })}
        </div>
      )}
      {copied && (
        <p role="status" data-saved-view-copied={copied} className="mt-1 text-micro font-medium text-emerald-700">
          Link copied
        </p>
      )}
      {copyError && (
        <p role="alert" className="mt-1 text-micro leading-snug text-rose-700">
          {copyError}
        </p>
      )}
      {naming ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <input
            ref={inputRef}
            value={name}
            onChange={(e) => onName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                save()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                cancel()
              }
            }}
            placeholder="Name this view"
            aria-label="Name this view"
            className="min-w-0 flex-1 rounded-md border border-slate-300 bg-surface px-2 py-1 text-meta text-slate-700 placeholder:text-slate-400 pointer-coarse:min-h-11"
          />
          <button
            type="button"
            onClick={save}
            disabled={!canSave}
            className="tap flex shrink-0 items-center justify-center gap-1 rounded-md border border-indigo-300 bg-surface px-2 py-1 font-medium text-indigo-700 hover:bg-indigo-50 disabled:pointer-events-none disabled:opacity-40"
            title="Save the active filters and board view under this name"
          >
            <Plus size={12} /> Save
          </button>
          <button
            type="button"
            onClick={cancel}
            className="tap shrink-0 rounded-md px-2 py-1 text-meta font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setNaming(true)}
          disabled={!canStartSave}
          className="tap mt-1.5 flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-slate-300 bg-surface px-2 py-1 font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 disabled:pointer-events-none disabled:opacity-40"
          title={
            canStartSave
              ? 'Save the active filters and this board view under a name'
              : 'Apply at least one filter first'
          }
        >
          <Plus size={12} /> Save current view
        </button>
      )}
      <button
        type="button"
        data-saved-view-share="current"
        onClick={() => void copyLink('current', shareUrl())}
        className="tap mt-1 flex w-full items-center justify-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-1 text-micro font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
        title="Copy a self-contained link that opens this exact view in another browser"
      >
        {copied === 'current' ? <Check size={12} aria-hidden /> : <Link2 size={12} aria-hidden />}
        Copy link to this view
      </button>
    </section>
  )
}
