import { useRef, useState } from 'react'
import { CalendarDays, Pencil, Plus, Trash2, X } from 'lucide-react'
import { periodPhase, periodProgress, periodsInOrder } from '@/domain/periods'
import { PERIOD_PHASE_CHIP, PERIOD_PHASE_LABEL } from '@/lib/periodStatus'
import { periodRangeLabel } from '@/lib/periodRange'
import { cn } from '@/lib/utils'
import { useDialogFocus } from '@/lib/useDialogFocus'
import { useStore } from '@/store'
import { NewPeriodForm, PeriodEditor } from './PeriodEditor'
import { VocabularySaveError } from './VocabularySaveError'

/**
 * Periods, in a window of their own, opened from the portfolio board's secondary bar beside Edit
 * objectives. The board itself keeps only the period picker for choosing which period is being
 * read; naming, dating, renaming and removing periods live here instead of crowding the board.
 *
 * A period with objectives committed to it stays listed with Delete disabled and says why, so the
 * control is always in the same place rather than disappearing for some periods.
 */
export function PeriodsDialog({ onClose }: { onClose: () => void }) {
  const periods = useStore((s) => s.periods)
  const objectives = useStore((s) => s.objectives)
  const addPeriod = useStore((s) => s.addPeriod)
  const updatePeriod = useStore((s) => s.updatePeriod)
  const removePeriod = useStore((s) => s.removePeriod)
  const dialogRef = useRef<HTMLDivElement>(null)
  useDialogFocus(dialogRef, onClose)

  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const ordered = periodsInOrder(periods)

  const createPeriod = (entry: { name: string; start?: string; end?: string }) => {
    const id = addPeriod(entry.name, entry.start, entry.end)
    if (id) setCreating(false)
  }

  return (
    <div
      data-periods-dialog
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-scrim/50 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="periods-dialog-title"
        onClick={(event) => event.stopPropagation()}
        className="my-auto flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-xl"
      >
        <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-700">
            <CalendarDays size={16} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="periods-dialog-title" className="text-title font-semibold text-slate-900">
              Periods
            </h2>
            <p className="mt-0.5 text-meta leading-relaxed text-slate-600">
              Name each period and set the window it covers. The portfolio board switches which
              period it displays; objectives are committed for a period and are due when it ends.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close periods"
            title="Close"
            className="tap grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-meta text-slate-600">
              {ordered.length === 0
                ? 'No periods yet.'
                : `${ordered.length} period${ordered.length === 1 ? '' : 's'}`}
            </p>
            {!creating && (
              <button
                type="button"
                onClick={() => {
                  setCreating(true)
                  setEditingId(null)
                }}
                className="tap flex shrink-0 items-center gap-1 rounded-md border border-violet-300 bg-surface px-2.5 py-1.5 text-meta font-medium text-violet-700 transition hover:bg-violet-50"
                title="Name a period and set its window"
              >
                <Plus size={13} aria-hidden /> New period
              </button>
            )}
          </div>

          {ordered.length === 0 && !creating && (
            <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center text-meta text-slate-600">
              Add a period before committing an objective to it.
            </div>
          )}

          {creating && (
            <div data-periods-new className="mt-3 rounded-lg border border-violet-200 bg-violet-50/40 px-3 py-2.5">
              <NewPeriodForm
                periods={periods}
                onCreate={createPeriod}
                onCancel={() => setCreating(false)}
              />
            </div>
          )}

          {ordered.length > 0 && (
            <div className="mt-3 space-y-2">
              {ordered.map((period) => {
                const inUse = objectives.filter((objective) => objective.periodId === period.id).length
                const range = periodRangeLabel(period)
                const phase = periodPhase(periodProgress(period))
                if (editingId === period.id) {
                  return (
                    <div key={period.id} data-period-row={period.id} className="rounded-lg border border-violet-200 bg-violet-50/40 px-3 py-2.5">
                      <PeriodEditor
                        period={period}
                        periods={periods}
                        onSave={(patch) => {
                          updatePeriod(period.id, patch)
                          setEditingId(null)
                        }}
                        onCancel={() => setEditingId(null)}
                      />
                    </div>
                  )
                }
                return (
                  <div
                    key={period.id}
                    data-period-row={period.id}
                    className="flex flex-wrap items-start gap-2 rounded-lg border border-slate-200 bg-surface px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="break-words text-meta font-semibold text-slate-800">{period.name}</span>
                        <span
                          data-period-phase={phase}
                          className={cn('rounded-md px-1.5 py-px text-micro font-bold uppercase tracking-wide ring-1', PERIOD_PHASE_CHIP[phase])}
                        >
                          {PERIOD_PHASE_LABEL[phase]}
                        </span>
                      </div>
                      <div className="mt-0.5 text-micro text-slate-600">{range ?? 'No window set'}</div>
                      <div className="mt-0.5 text-micro text-slate-500">
                        {inUse === 0
                          ? 'No objectives committed'
                          : `${inUse} objective${inUse === 1 ? '' : 's'} committed`}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                      <button
                        type="button"
                        aria-label={`Edit period ${period.name}`}
                        onClick={() => {
                          setEditingId(period.id)
                          setCreating(false)
                        }}
                        className="tap flex items-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition hover:border-violet-300 hover:text-violet-700"
                        title={`Edit ${period.name}'s name and window`}
                      >
                        <Pencil size={12} aria-hidden /> Edit period
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete period ${period.name}`}
                        disabled={inUse > 0}
                        onClick={() => removePeriod(period.id)}
                        className="tap flex items-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition enabled:hover:border-rose-300 enabled:hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                        title={
                          inUse > 0
                            ? `Delete ${period.name}. Move or remove its ${inUse} committed objective${inUse === 1 ? '' : 's'} first.`
                            : `Delete ${period.name}`
                        }
                      >
                        <Trash2 size={12} aria-hidden /> Delete period
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <VocabularySaveError lists={['periods']} />
        </div>

        <div className="flex shrink-0 items-center justify-end border-t border-slate-100 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="tap rounded-md border border-slate-200 bg-surface px-3 py-1.5 text-meta font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
