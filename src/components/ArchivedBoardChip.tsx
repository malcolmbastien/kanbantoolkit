import { Archive, ArchiveRestore } from 'lucide-react'
import { useStore } from '@/store'

/**
 * Shown while the board you are looking at is archived: it is out of the picker, the
 * workspace's live lists and the rollups, and fully read-only until it is unarchived.
 *
 * A chip rather than a whole strip, so both board surfaces can carry it inside the strip
 * they already have. Unarchiving is the one act an archived board still allows.
 */
export function ArchivedBoardChip() {
  const boardId = useStore((s) => s.boardId)
  const archived = useStore((s) => Boolean(s.boards.find((b) => b.id === s.boardId)?.archived))
  const unarchiveBoard = useStore((s) => s.unarchiveBoard)

  if (!archived) return null
  return (
    <span
      data-archived-board-chip
      className="flex items-center gap-1.5 rounded bg-slate-500/30 px-1.5 py-px font-semibold text-slate-200"
    >
      <Archive size={11} aria-hidden /> archived — read-only
      <button
        type="button"
        onClick={() => unarchiveBoard(boardId)}
        title="Unarchive this board — return it to the live boards"
        className="ml-0.5 inline-flex items-center gap-1 rounded bg-white/15 px-1.5 py-px font-medium text-white transition hover:bg-white/25"
      >
        <ArchiveRestore size={10} aria-hidden /> Unarchive
      </button>
    </span>
  )
}
