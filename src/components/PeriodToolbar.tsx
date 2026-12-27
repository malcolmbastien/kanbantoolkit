import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import type { Period } from '@/domain/types'
import { useStore } from '@/store'
import { VocabularySaveError } from './VocabularySaveError'

/**
 * The Add objective control in the main portfolio UI while editing objectives. The period is
 * chosen in the main period summary picker above; this bar adds an objective to that period.
 */
export function PeriodToolbar({
  periods,
  periodId,
  onAdded,
}: {
  periods: Period[]
  periodId: string
  onAdded?: (id: string) => void
}) {
  const addObjective = useStore((s) => s.addObjective)
  const selected = periods.find((p) => p.id === periodId)
  const objectiveTitle = useRef<HTMLInputElement>(null)
  const [newTitle, setNewTitle] = useState('')

  const add = () => {
    const title = newTitle.trim()
    if (!periodId || title.length < 2) return
    const id = addObjective(title, periodId)
    if (!id) return
    setNewTitle('')
    objectiveTitle.current?.focus()
    onAdded?.(id)
  }

  return (
    <div data-period-toolbar className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-surface px-3 py-2">
        <span className="text-meta font-medium text-slate-700">Add objective</span>
        <input
          ref={objectiveTitle}
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            add()
          }}
          placeholder={`New objective in ${selected?.name ?? 'a period'}…`}
          className="w-56 rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta text-slate-700 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-violet-300"
        />
        <button
          type="button"
          disabled={!periodId || newTitle.trim().length < 2}
          onClick={add}
          className="flex items-center gap-1 rounded-md bg-solid-indigo-600 px-2.5 py-1 text-meta font-medium text-white hover:bg-solid-indigo-500 disabled:opacity-40"
        >
          <Plus size={12} /> New objective
        </button>
        {selected && <span className="text-micro text-slate-500">in {selected.name}</span>}
      </div>
      <VocabularySaveError lists={['periods', 'objectives', 'keyResults']} />
    </div>
  )
}
