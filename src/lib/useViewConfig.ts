import { useStore } from '@/store'
import { viewConfigOf, type ViewConfiguration } from '@/domain/filters'

/** One board's reading choices, subscribed so a change to any of them re-renders the caller. */
export function useViewConfig(boardId: string): ViewConfiguration {
  const boardDetail = useStore((s) => s.boardDetail)
  const boardSort = useStore((s) => s.boardSort)
  const boardGrouping = useStore((s) => s.boardGrouping)
  const boardDensity = useStore((s) => s.boardDensity)
  const filterDisplay = useStore((s) => s.filterDisplay)
  return viewConfigOf(
    { boardDetail, boardSort, boardGrouping, boardDensity, filterDisplay },
    boardId,
  )
}
