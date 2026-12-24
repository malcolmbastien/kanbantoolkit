import { Check, Plus, Trash2 } from 'lucide-react'
import type { SavedFilter } from '@/domain/filters'
import { cn } from '@/lib/utils'

/**
 * A board's saved filters, shared by the Card filters drawer and the board Search view so both
 * surfaces read the same entries, mark the active one the same way, and confirm deletion in the
 * same words.
 */
export function SavedFiltersSection({
  saved,
  activeId,
  onApply,
  onRemove,
  name,
  onName,
  onSave,
  canSave,
}: {
  saved: SavedFilter[]
  /** The saved set that matches what is currently active, if any. */
  activeId?: string
  onApply: (id: string) => void
  onRemove: (id: string) => void
  name: string
  onName: (n: string) => void
  onSave: () => void
  canSave: boolean
}) {
  return (
    <section>
      <div className="mb-1.5 text-meta font-semibold uppercase tracking-wide text-slate-600">Saved filters</div>
      {saved.length === 0 ? (
        <p className="text-micro text-slate-600">Nothing saved yet.</p>
      ) : (
        <div className="space-y-1">
          {saved.map((s) => {
            const active = s.id === activeId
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
                  title={`Apply the ${s.name} filters`}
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
                    title="Saved before presets were per board, so it shows on every board"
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
                <button
                  type="button"
                  onClick={() => onRemove(s.id)}
                  className="tap flex shrink-0 items-center justify-center rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  title={`Delete saved filter “${s.name}”`}
                  aria-label={`Delete saved filter ${s.name}`}
                >
                  <Trash2 size={12} aria-hidden />
                </button>
              </div>
            )
          })}
        </div>
      )}
      <div className="mt-1.5 flex items-center gap-1">
        <input
          value={name}
          onChange={(e) => onName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && canSave) onSave()
          }}
          placeholder="Name these filters"
          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-surface px-2 py-1 text-meta text-slate-700 placeholder:text-slate-400 pointer-coarse:min-h-11"
        />
        <button
          type="button"
          onClick={onSave}
          disabled={!canSave}
          className="tap flex shrink-0 items-center justify-center gap-1 rounded-md border border-indigo-300 bg-surface px-2 py-1 font-medium text-indigo-700 hover:bg-indigo-50 disabled:pointer-events-none disabled:opacity-40"
          title="Save the active filters under this name"
        >
          <Plus size={12} /> Save
        </button>
      </div>
    </section>
  )
}
