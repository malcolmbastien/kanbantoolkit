import { useId, useRef, useState } from 'react'
import { CalendarDays, X } from 'lucide-react'
import {
  applySchedulePatch,
  clearSchedulePatch,
  milestoneSchedulePatch,
  scheduleRefusalMessage,
  scheduleValidationError,
  type ScheduleDates,
  type SchedulePatch,
} from '@/domain/timelineSchedule'
import { useDialogFocus } from '@/lib/useDialogFocus'

/**
 * The timeline's small date editor. A popover on a wide window and a bottom panel on a phone —
 * the same fields and the same validation, so a keyboard or touch reader gets the same door as a
 * drag. Saving hands one patch to the timeline's single scheduling seam; a refusal leaves the
 * editor open so the person can see what was not accepted.
 */
export function TimelineScheduleEditor({
  title,
  dates,
  todayIso,
  onSave,
  onClose,
}: {
  title: string
  dates: ScheduleDates
  todayIso: string
  onSave: (patch: SchedulePatch) => boolean
  onClose: () => void
}) {
  const [start, setStart] = useState(dates.targetStartDate ?? '')
  const [end, setEnd] = useState(dates.targetEndDate ?? '')
  const [due, setDue] = useState(dates.dueDate ?? '')
  const [error, setError] = useState<string | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const headingId = useId()
  useDialogFocus(panel, onClose, true)

  const current: ScheduleDates = {
    targetStartDate: start || undefined,
    targetEndDate: end || undefined,
    dueDate: due || undefined,
  }

  const save = (patch: SchedulePatch) => {
    const next = applySchedulePatch(current, patch)
    const refusal = scheduleValidationError(next)
    if (refusal) {
      setError(scheduleRefusalMessage(refusal))
      return
    }
    if (!onSave(patch)) {
      setError('Those dates could not be saved.')
      return
    }
    onClose()
  }

  const markMilestone = () => {
    const patch = milestoneSchedulePatch(current, todayIso)
    const next = applySchedulePatch(current, patch)
    setStart(next.targetStartDate ?? '')
    setEnd(next.targetEndDate ?? '')
    setError(null)
  }

  const clear = () => {
    const patch = clearSchedulePatch(current)
    if (!onSave(patch)) {
      setError('Those dates could not be cleared.')
      return
    }
    onClose()
  }

  return (
    <div
      ref={panel}
      data-timeline-schedule-editor
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      className="fixed inset-x-2 bottom-2 z-50 max-h-[85dvh] overflow-y-auto rounded-xl border border-slate-300 bg-surface p-3 shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
    >
      <div className="mb-2 flex items-center gap-2">
        <CalendarDays size={15} className="shrink-0 text-slate-500" aria-hidden />
        <h2 id={headingId} className="min-w-0 flex-1 truncate text-title font-semibold text-slate-900">
          Dates · {title}
        </h2>
        <button
          type="button"
          aria-label="Close date editor"
          onClick={onClose}
          className="tap grid place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <X size={16} aria-hidden />
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-1 text-micro font-semibold uppercase tracking-wide text-slate-600">
          Target start
          <input
            type="date"
            data-timeline-schedule-start
            value={start}
            onChange={(event) => {
              setStart(event.target.value)
              setError(null)
            }}
            className="tap w-full rounded-md border border-slate-200 bg-surface px-2 py-1 text-base text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200 sm:text-meta"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-micro font-semibold uppercase tracking-wide text-slate-600">
          Target end
          <input
            type="date"
            data-timeline-schedule-end
            value={end}
            onChange={(event) => {
              setEnd(event.target.value)
              setError(null)
            }}
            className="tap w-full rounded-md border border-slate-200 bg-surface px-2 py-1 text-base text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200 sm:text-meta"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-micro font-semibold uppercase tracking-wide text-slate-600 sm:col-span-2">
          Due date
          <input
            type="date"
            data-timeline-schedule-due
            value={due}
            onChange={(event) => {
              setDue(event.target.value)
              setError(null)
            }}
            className="tap w-full rounded-md border border-slate-200 bg-surface px-2 py-1 text-base text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200 sm:text-meta"
          />
        </label>
      </div>
      {error && (
        <p role="alert" data-timeline-schedule-error className="mt-2 rounded-md border border-rose-200 bg-rose-50 px-2 py-1.5 text-micro text-rose-800">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-timeline-schedule-save
          onClick={() => save(current)}
          className="tap rounded-md bg-solid-indigo-600 px-2.5 py-1 text-meta font-semibold text-white hover:bg-solid-indigo-700"
        >
          Save dates
        </button>
        <button
          type="button"
          data-timeline-schedule-milestone
          onClick={markMilestone}
          className="tap rounded-md border border-slate-200 px-2 py-1 text-meta font-medium text-slate-700 hover:bg-slate-100"
        >
          Mark as milestone
        </button>
        <button
          type="button"
          data-timeline-schedule-clear
          onClick={clear}
          className="tap rounded-md px-2 py-1 text-meta font-medium text-rose-700 hover:bg-rose-50"
        >
          Clear dates
        </button>
      </div>
      <p className="mt-2 text-micro leading-snug text-slate-500">
        Drag a bar to move its plan, drag its edges to resize, or drag a due diamond to move the promise.
        Mark as milestone keeps one target day.
      </p>
    </div>
  )
}
