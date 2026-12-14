import { useEffect, useRef, useState } from 'react'
import { Gauge } from 'lucide-react'
import { useStore } from '@/store'
import { useDialogFocus } from '@/lib/useDialogFocus'

/**
 * Asks for a reason when a move would exceed a WIP limit on a `justify` board.
 * The reason is recorded on the card (and in its log); cancelling drops the move.
 */
export function ReasonDialog() {
  const prompt = useStore((s) => s.wipPrompt)
  const confirm = useStore((s) => s.confirmWipPrompt)
  const cancel = useStore((s) => s.cancelWipPrompt)
  const [reason, setReason] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  // The reason is the question: the caret belongs in it, and cancelling gives the caret back to
  // the card that was dropped.
  useDialogFocus(dialogRef, cancel, Boolean(prompt), 'textarea')

  useEffect(() => {
    if (prompt) setReason('')
  }, [prompt])

  if (!prompt) return null

  const submit = () => {
    if (!reason.trim()) return
    confirm(reason)
  }

  return (
    <div data-reason-dialog className="fixed inset-0 z-[60] grid place-items-center bg-scrim/50 p-4" onClick={cancel}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="WIP limit exceeded"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm overflow-hidden rounded-lg border border-slate-200 bg-surface shadow-xl"
      >
        <div className="flex items-start gap-2.5 px-4 py-3">
          <Gauge size={16} className="mt-0.5 shrink-0 text-amber-500" />
          <div className="min-w-0">
            <div className="text-title font-semibold text-slate-800">WIP limit exceeded</div>
            <p className="mt-1 text-meta leading-relaxed text-slate-600">
              Moving this card into “{prompt.laneName}” takes it over its limit of {prompt.limit}. Give a reason to continue — it is
              recorded on the card.
            </p>
          </div>
        </div>
        <div className="px-4 pb-3">
          <textarea
            ref={inputRef}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Why is this overrun OK?"
            className="tap w-full resize-y rounded-md border border-slate-200 px-2 py-1.5 text-meta outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5">
          <button
            onClick={cancel}
            className="tap rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            disabled={!reason.trim()}
            onClick={submit}
            className="tap rounded-md bg-solid-amber-600 px-2.5 py-1 text-meta font-semibold text-white hover:bg-solid-amber-500 disabled:opacity-40"
          >
            Move with reason
          </button>
        </div>
      </div>
    </div>
  )
}
