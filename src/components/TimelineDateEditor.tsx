import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { CalendarDays, X } from 'lucide-react'
import {
  applySchedulePatch,
  scheduleRefusalMessage,
  scheduleValidationError,
  type ScheduleDates,
  type SchedulePatch,
} from '@/domain/timelineSchedule'
import { useDialogFocus } from '@/lib/useDialogFocus'

/** The viewport box of the control that opened the inline date editor. */
export interface DateEditorAnchor {
  left: number
  top: number
  right: number
  bottom: number
  width: number
}

const DATE_TRIGGER =
  '[data-timeline-bar-id], [data-timeline-milestone-id], [data-timeline-due-id], [data-timeline-label-dates], [data-timeline-unscheduled-schedule]'

/**
 * The Timeline's compact inline date editor: three date fields anchored beside the entry that was
 * clicked, so changing a plan does not require walking through the whole side drawer.
 */
export function TimelineDateEditor({
  title,
  dates,
  anchor,
  onSave,
  onOpenDetails,
  onClose,
}: {
  title: string
  dates: ScheduleDates
  anchor: DateEditorAnchor
  onSave: (patch: SchedulePatch) => boolean
  onOpenDetails: () => void
  onClose: () => void
}) {
  const [start, setStart] = useState(dates.targetStartDate ?? '')
  const [end, setEnd] = useState(dates.targetEndDate ?? '')
  const [due, setDue] = useState(dates.dueDate ?? '')
  const [error, setError] = useState<string | null>(null)
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const headingId = useId()
  useDialogFocus(panel, onClose, true, '[data-timeline-date-start]')

  const current: ScheduleDates = {
    targetStartDate: start || undefined,
    targetEndDate: end || undefined,
    dueDate: due || undefined,
  }

  useLayoutEffect(() => {
    const element = panel.current
    if (!element) return
    const pad = 8
    const box = element.getBoundingClientRect()
    const width = box.width
    const height = box.height
    const left = Math.min(Math.max(pad, anchor.left + anchor.width / 2 - width / 2), window.innerWidth - width - pad)
    let top = anchor.bottom + 6
    if (top + height > window.innerHeight - pad) top = anchor.top - height - 6
    if (top + height > window.innerHeight - pad) top = Math.max(pad, (window.innerHeight - height) / 2)
    if (top < pad) top = pad
    setPosition({ left: Math.max(pad, left), top })
  }, [anchor])

  // Outside presses close without activating the board underneath; pressing another Timeline date
  // trigger closes this editor and lets that control open its own.
  useEffect(() => {
    const panelContains = (target: EventTarget | null) =>
      target instanceof Node && Boolean(panel.current?.contains(target))
    const isTrigger = (target: EventTarget | null) =>
      target instanceof Element && Boolean(target.closest(DATE_TRIGGER))
    const removeBlocker = (blocker: (event: MouseEvent) => void, timer: number) => {
      window.removeEventListener('click', blocker, true)
      window.clearTimeout(timer)
    }
    const onDown = (event: PointerEvent) => {
      if (panelContains(event.target)) return
      if (isTrigger(event.target)) {
        closeRef.current()
        return
      }
      const blocker = (click: MouseEvent) => {
        click.preventDefault()
        click.stopPropagation()
        removeBlocker(blocker, timer)
      }
      const timer = window.setTimeout(() => removeBlocker(blocker, timer), 400)
      window.addEventListener('click', blocker, true)
      closeRef.current()
    }
    const onResize = () => closeRef.current()
    const onScroll = (event: Event) => {
      if (!panelContains(event.target)) closeRef.current()
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [])

  const closedIfEmpty = (patch: SchedulePatch): boolean => {
    if (Object.keys(patch).length === 0) {
      onClose()
      return true
    }
    return false
  }

  const save = () => {
    const refusal = scheduleValidationError(current)
    if (refusal) {
      setError(scheduleRefusalMessage(refusal))
      return
    }
    const patch: SchedulePatch = {}
    if ((dates.targetStartDate ?? undefined) !== current.targetStartDate) patch.targetStartDate = current.targetStartDate
    if ((dates.targetEndDate ?? undefined) !== current.targetEndDate) patch.targetEndDate = current.targetEndDate
    if ((dates.dueDate ?? undefined) !== current.dueDate) patch.dueDate = current.dueDate
    if (closedIfEmpty(patch)) return
    if (!onSave(patch)) {
      setError('Those dates could not be saved.')
      return
    }
    onClose()
  }

  const clear = () => {
    const next = applySchedulePatch(current, {
      targetStartDate: undefined,
      targetEndDate: undefined,
      dueDate: undefined,
    })
    setStart(next.targetStartDate ?? '')
    setEnd(next.targetEndDate ?? '')
    setDue(next.dueDate ?? '')
    const patch: SchedulePatch = {}
    if (dates.targetStartDate !== undefined) patch.targetStartDate = undefined
    if (dates.targetEndDate !== undefined) patch.targetEndDate = undefined
    if (dates.dueDate !== undefined) patch.dueDate = undefined
    if (closedIfEmpty(patch)) return
    if (!onSave(patch)) {
      setError('Those dates could not be cleared.')
      return
    }
    onClose()
  }

  return (
    <div
      ref={panel}
      data-timeline-date-editor
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      style={{
        left: position?.left ?? anchor.left,
        top: position?.top ?? anchor.bottom + 6,
      }}
      onMouseDown={(event) => event.stopPropagation()}
      className="fixed z-[70] w-[min(22rem,calc(100vw-1rem))] rounded-xl border border-slate-300 bg-surface p-3 shadow-2xl"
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
      <div className="grid grid-cols-2 gap-2">
        <label className="flex min-w-0 flex-col gap-1 text-micro font-semibold uppercase tracking-wide text-slate-600">
          Target start
          <input
            type="date"
            data-timeline-date-start
            value={start}
            max={end || undefined}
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
            data-timeline-date-end
            value={end}
            min={start || undefined}
            onChange={(event) => {
              setEnd(event.target.value)
              setError(null)
            }}
            className="tap w-full rounded-md border border-slate-200 bg-surface px-2 py-1 text-base text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200 sm:text-meta"
          />
        </label>
        <label className="col-span-2 flex min-w-0 flex-col gap-1 text-micro font-semibold uppercase tracking-wide text-slate-600">
          Due date
          <input
            type="date"
            data-timeline-date-due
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
        <p role="alert" data-timeline-date-error className="mt-2 rounded-md border border-rose-200 bg-rose-50 px-2 py-1.5 text-micro text-rose-800">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-timeline-date-save
          onClick={save}
          className="tap rounded-md bg-solid-indigo-600 px-2.5 py-1 text-meta font-semibold text-white hover:bg-solid-indigo-700"
        >
          Save dates
        </button>
        <button
          type="button"
          data-timeline-date-clear
          onClick={clear}
          className="tap rounded-md px-2 py-1 text-meta font-medium text-rose-700 hover:bg-rose-50"
        >
          Clear dates
        </button>
        <button
          type="button"
          data-timeline-date-open
          onClick={onOpenDetails}
          className="tap ml-auto rounded-md px-1.5 py-1 text-micro font-medium text-slate-600 hover:bg-slate-100 hover:text-indigo-700"
        >
          Open details
        </button>
      </div>
    </div>
  )
}
