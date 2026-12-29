import { ArrowRight } from 'lucide-react'
import { commitTargets } from '@/domain/commit'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'

/**
 * The per-option hand-off action beside a Ready to commit card: sends that option right, into a
 * delivery flow. A board with one destination commits straight away; a Team board opens the
 * destination picker.
 */
export function SendToDelivery({
  boardId,
  itemId,
  title,
  compact = false,
}: {
  boardId: string
  itemId: string
  title: string
  compact?: boolean
}) {
  const commitOption = useStore((s) => s.commitOption)
  const openCommitPicker = useStore((s) => s.openCommitPicker)
  const boards = useStore((s) => s.boards)
  const flows = useStore((s) => s.flows)

  const send = () => {
    const targets = commitTargets(flows, boards.find((entry) => entry.id === boardId))
    if (targets.length === 1) commitOption(itemId, boardId, targets[0].id)
    else openCommitPicker(itemId, boardId)
  }

  const label = `Send “${title}” to Delivery`
  return (
    <button
      type="button"
      data-send-to-delivery={itemId}
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation()
        send()
      }}
      className={cn(
        'tap flex shrink-0 items-center justify-center rounded-lg border border-indigo-300 bg-surface text-indigo-700 shadow-xs transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 pointer-coarse:min-h-[44px] pointer-coarse:min-w-[44px]',
        compact ? 'h-6 w-6' : 'h-8 w-8',
      )}
    >
      <ArrowRight size={compact ? 13 : 16} strokeWidth={2.25} aria-hidden />
    </button>
  )
}
