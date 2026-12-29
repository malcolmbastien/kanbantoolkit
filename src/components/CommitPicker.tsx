import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { commitTargets } from '@/domain/commit'
import { flowTitle } from '@/domain/flows'
import { useMay } from '@/lib/permissions'
import { useDialogFocus } from '@/lib/useDialogFocus'
import { useStore } from '@/store'

/** The commitment destination picker, and the reason prompt a justify WIP limit asks for. */
export function CommitPicker() {
  const pick = useStore((s) => s.commitPick)
  const close = useStore((s) => s.closeCommitPicker)
  const commit = useStore((s) => s.commitOption)
  const commitOptions = useStore((s) => s.commitOptions)
  const items = useStore((s) => s.items)
  const boards = useStore((s) => s.boards)
  const flows = useStore((s) => s.flows)
  const may = useMay()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | undefined>(undefined)
  const dialogRef = useRef<HTMLDivElement>(null)
  useDialogFocus(dialogRef, close, Boolean(pick))
  useEffect(() => {
    if (!pick) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pick, close])
  const ids = pick ? (pick.itemIds ?? (pick.itemId ? [pick.itemId] : [])) : []
  useEffect(() => {
    setError(undefined)
    setReason('')
  }, [pick?.itemId, pick?.itemIds?.join('|'), pick?.held?.laneId])
  if (!pick || !may('item.write')) return null
  const item = ids.length === 1 ? items.find((entry) => entry.id === ids[0]) : undefined
  const board = boards.find((entry) => entry.id === pick.boardId)
  if (!board || ids.length === 0 || (ids.length === 1 && !item)) return null
  const heading = ids.length === 1 ? `Commit “${item?.title}”` : `Send ${ids.length} options to Delivery`
  const targets = commitTargets(flows, board)
  const targetId = pick.targetFlowId ?? targets[0]?.id
  const run = (flowId: string, why?: string) => {
    if (pick.itemIds) {
      const outcome = commitOptions(pick.itemIds, pick.boardId, flowId)
      if (outcome.kind === 'refused') setError(outcome.message)
      return
    }
    if (!pick.itemId) return
    const outcome = commit(pick.itemId, pick.boardId, flowId, why)
    if (outcome.kind === 'refused') setError(outcome.refusal.message)
  }
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-scrim/30 p-4" data-commit-picker-scrim onMouseDown={(event) => {
      if (event.target === event.currentTarget) close()
    }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={heading} data-commit-picker className="w-full max-w-sm rounded-lg border border-slate-200 bg-surface p-3 text-meta text-slate-800 shadow-2xl">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-body font-semibold text-slate-900">{heading}</h2>
          <button type="button" onClick={close} aria-label="Close" className="tap rounded p-1 text-slate-500 hover:bg-slate-100">
            <X size={14} />
          </button>
        </div>
        {pick.held ? (
          <div className="space-y-2">
            <p className="text-meta text-slate-700">{pick.held.message}</p>
            <input
              autoFocus
              aria-label="Reason for exceeding the WIP limit"
              placeholder="Why commit over the limit?"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-meta outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={close} className="tap rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100">Cancel</button>
              <button
                type="button"
                disabled={!reason.trim() || !targetId}
                onClick={() => targetId && run(targetId, reason.trim())}
                className="tap rounded-md bg-solid-indigo-600 px-2.5 py-1 font-medium text-white disabled:opacity-40"
              >
                Commit with reason
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="mb-1 text-meta text-slate-600">Choose a delivery flow on this board.</p>
            {targets.map((flow) => (
              <button
                key={flow.id}
                type="button"
                onClick={() => run(flow.id)}
                className="tap flex w-full items-center gap-2 rounded-md border border-slate-200 px-2.5 py-2 text-left text-meta hover:border-indigo-300 hover:bg-indigo-50"
              >
                <span className="flex-1">{flowTitle(flow)}</span>
                <span className="text-micro uppercase tracking-wide text-slate-500">{flow.kind}</span>
              </button>
            ))}
            {targets.length === 0 && <p className="text-slate-600">This board has no delivery flow to commit into.</p>}
          </div>
        )}
        {error && <p role="status" className="mt-2 text-micro font-medium text-rose-700">{error}</p>}
      </div>
    </div>
  )
}
