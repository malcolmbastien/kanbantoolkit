import { useState } from 'react'
import type { Period } from '@/domain/types'

const field = 'flex flex-col gap-0.5 text-micro font-medium text-slate-600'

/**
 * The small inline form that edits one period's name and window. Shared by the read-mode period
 * summary and the Edit objectives toolbar so period editing has one validation and one set of
 * controls wherever it is opened.
 */
export function PeriodEditor({
  period,
  periods,
  onSave,
  onCancel,
}: {
  period: Period
  periods: Period[]
  onSave: (patch: Pick<Period, 'name' | 'start' | 'end'>) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(period.name)
  const [start, setStart] = useState(period.start ?? '')
  const [end, setEnd] = useState(period.end ?? '')
  const [error, setError] = useState('')

  const save = () => {
    const label = name.trim()
    if (!label) {
      setError('A period needs a name.')
      return
    }
    if (periods.some((p) => p.id !== period.id && p.name.trim().toLowerCase() === label.toLowerCase())) {
      setError('A period with that name already exists.')
      return
    }
    if (start && end && end < start) {
      setError('The period must end on or after the day it starts.')
      return
    }
    onSave({ name: label, start: start || undefined, end: end || undefined })
  }

  return (
    <div data-period-editor className="flex max-w-2xl flex-wrap items-end gap-2">
      <label className={field}>
        Name
        <input
          autoFocus
          aria-label="Edit period name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              save()
            }
            if (event.key === 'Escape') onCancel()
          }}
          className="w-44 rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-violet-300"
        />
      </label>
      <label className={field}>
        Starts
        <input
          type="date"
          aria-label="Period start"
          value={start}
          onChange={(event) => setStart(event.target.value)}
          className="rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-violet-300"
        />
      </label>
      <label className={field}>
        Ends
        <input
          type="date"
          aria-label="Period end"
          value={end}
          onChange={(event) => setEnd(event.target.value)}
          className="rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-violet-300"
        />
      </label>
      <button
        type="button"
        onClick={save}
        className="rounded-md bg-solid-violet-700 px-2.5 py-1 text-meta font-medium text-white transition hover:bg-solid-violet-600"
      >
        Save period
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="rounded-md border border-slate-200 px-2.5 py-1 text-meta font-medium text-slate-600 transition hover:border-slate-300"
      >
        Cancel
      </button>
      {error && (
        <span role="alert" className="text-micro font-medium text-rose-700">
          {error}
        </span>
      )}
    </div>
  )
}


/**
 * The inline form that names a new period and sets its window. Opened from the Periods window so
 * period creation and editing validate in one place without entering Edit objectives.
 */
export function NewPeriodForm({
  periods,
  onCreate,
  onCancel,
}: {
  periods: Period[]
  onCreate: (period: Pick<Period, 'name' | 'start' | 'end'>) => void
  onCancel: () => void
}) {
  const [name, setName] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [error, setError] = useState('')

  const create = () => {
    const label = name.trim()
    if (!label) {
      setError('A period needs a name.')
      return
    }
    if (periods.some((p) => p.name.trim().toLowerCase() === label.toLowerCase())) {
      setError('A period with that name already exists.')
      return
    }
    if (start && end && end < start) {
      setError('The period must end on or after the day it starts.')
      return
    }
    onCreate({ name: label, start: start || undefined, end: end || undefined })
  }

  return (
    <div data-new-period-form className="flex max-w-2xl flex-wrap items-end gap-2">
      <label className={field}>
        New period
        <input
          autoFocus
          aria-label="New period"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              create()
            }
            if (event.key === 'Escape') onCancel()
          }}
          placeholder="e.g. FY27 Q1"
          className="w-40 rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-violet-300"
        />
      </label>
      <label className={field}>
        Starts
        <input
          type="date"
          aria-label="New period start"
          value={start}
          onChange={(event) => setStart(event.target.value)}
          className="rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-violet-300"
        />
      </label>
      <label className={field}>
        Ends
        <input
          type="date"
          aria-label="New period end"
          value={end}
          onChange={(event) => setEnd(event.target.value)}
          className="rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-violet-300"
        />
      </label>
      <button
        type="button"
        disabled={!name.trim()}
        onClick={create}
        className="rounded-md bg-solid-violet-700 px-2.5 py-1 text-meta font-medium text-white transition hover:bg-solid-violet-600 disabled:opacity-40"
      >
        Create period
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="rounded-md border border-slate-200 px-2.5 py-1 text-meta font-medium text-slate-600 transition hover:border-slate-300"
      >
        Cancel
      </button>
      <span className="text-micro text-slate-500">
        The window is the objective's deadline: a period's work is due when it ends.
      </span>
      {error && (
        <span role="alert" className="text-micro font-medium text-rose-700">
          {error}
        </span>
      )}
    </div>
  )
}
