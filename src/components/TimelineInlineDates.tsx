import { useEffect, useState } from 'react'
import { announce } from '@/lib/announce'
import {
  scheduleRefusalMessage,
  scheduleValidationError,
  type ScheduleDates,
  type SchedulePatch,
} from '@/domain/timelineSchedule'
import { cn } from '@/lib/utils'

/**
 * The Timeline's inline date fields: three native date inputs on the row itself, so a plan is
 * read and changed in place without opening a popup or the full side drawer.
 */
export function TimelineInlineDates({
  itemId,
  itemTitle,
  dates,
  editable,
  onSave,
  onError,
  deferCommit = false,
  className,
}: {
  itemId: string
  itemTitle: string
  dates: ScheduleDates
  editable: boolean
  onSave: (id: string, patch: SchedulePatch) => boolean
  onError?: (message: string | null) => void
  /** Undated rows commit all three fields together when focus leaves, so setting a plan does not move the row mid-edit. */
  deferCommit?: boolean
  className?: string
}) {
  const [start, setStart] = useState(dates.targetStartDate ?? '')
  const [end, setEnd] = useState(dates.targetEndDate ?? '')
  const [due, setDue] = useState(dates.dueDate ?? '')

  useEffect(() => {
    setStart(dates.targetStartDate ?? '')
    setEnd(dates.targetEndDate ?? '')
    setDue(dates.dueDate ?? '')
  }, [itemId, dates.targetStartDate, dates.targetEndDate, dates.dueDate])

  const current: ScheduleDates = {
    targetStartDate: start || undefined,
    targetEndDate: end || undefined,
    dueDate: due || undefined,
  }

  const patchFor = (next: ScheduleDates): SchedulePatch => {
    const patch: SchedulePatch = {}
    if ((dates.targetStartDate ?? undefined) !== next.targetStartDate) patch.targetStartDate = next.targetStartDate
    if ((dates.targetEndDate ?? undefined) !== next.targetEndDate) patch.targetEndDate = next.targetEndDate
    if ((dates.dueDate ?? undefined) !== next.dueDate) patch.dueDate = next.dueDate
    return patch
  }

  const save = (next: ScheduleDates): boolean => {
    const patch = patchFor(next)
    if (Object.keys(patch).length === 0) {
      onError?.(null)
      return true
    }
    if (!onSave(itemId, patch)) {
      onError?.('Those dates could not be saved.')
      return false
    }
    onError?.(null)
    return true
  }

  const change = (
    field: 'targetStartDate' | 'targetEndDate' | 'dueDate',
    raw: string,
    setter: (value: string) => void,
  ) => {
    setter(raw)
    const nextValue = raw || undefined
    const next: ScheduleDates = {
      targetStartDate: field === 'targetStartDate' ? nextValue : current.targetStartDate,
      targetEndDate: field === 'targetEndDate' ? nextValue : current.targetEndDate,
      dueDate: field === 'dueDate' ? nextValue : current.dueDate,
    }
    const refusal = scheduleValidationError(next)
    if (refusal) {
      const message = scheduleRefusalMessage(refusal)
      onError?.(message)
      announce(message)
      return
    }
    if (deferCommit) {
      onError?.(null)
      return
    }
    save(next)
  }

  const commitDeferred = () => {
    if (!deferCommit) return
    const next: ScheduleDates = {
      targetStartDate: start || undefined,
      targetEndDate: end || undefined,
      dueDate: due || undefined,
    }
    const refusal = scheduleValidationError(next)
    if (refusal) {
      const message = scheduleRefusalMessage(refusal)
      onError?.(message)
      announce(message)
      return
    }
    save(next)
  }

  const field = (
    key: 'targetStartDate' | 'targetEndDate' | 'dueDate',
    label: string,
    value: string,
    setter: (value: string) => void,
    dataAttr: string,
    min?: string,
    max?: string,
  ) => (
    <label className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-500">
      <span className="truncate">{label}</span>
      <input
        type="date"
        {...{ [dataAttr]: itemId }}
        aria-label={`${label} for ${itemTitle}`}
        value={value}
        min={min || undefined}
        max={max || undefined}
        disabled={!editable}
        onChange={(event) => change(key, event.target.value, setter)}
        className="h-6 w-full min-w-0 rounded border border-slate-200 bg-surface px-1 text-base font-normal text-slate-700 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60 sm:text-micro"
      />
    </label>
  )

  return (
    <div
      data-timeline-inline-dates={itemId}
      onBlur={(event) => {
        if (!deferCommit) return
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
        commitDeferred()
      }}
      className={cn('grid min-w-0 grid-cols-3 gap-1', className)}
    >
      {field('targetStartDate', 'Target start', start, setStart, 'data-timeline-inline-date-start', undefined, end || undefined)}
      {field('targetEndDate', 'Target end', end, setEnd, 'data-timeline-inline-date-end', start || undefined, undefined)}
      {field('dueDate', 'Due date', due, setDue, 'data-timeline-inline-date-due', undefined, undefined)}
    </div>
  )
}
