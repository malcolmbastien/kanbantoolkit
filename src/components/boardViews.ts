import { Archive, CalendarRange, ChartNoAxesGantt, LayoutDashboard, Lightbulb, Rocket, Search, TrendingUp, Waypoints, type LucideIcon } from 'lucide-react'
import { isPortfolio } from '@/domain/board'
import { isBoardSurface } from '@/store/view'
import type { Board } from '@/domain/types'

/**
 * The views a board offers, said once.
 *
 * A wide window draws them as the top bar's navigation; a narrow one draws them as the view bar at
 * the foot of the screen, with what does not fit there under More. Both read this list, so the two
 * cannot disagree about which views a board has, in which order, or which one is current.
 */

export type BoardViewId = 'board' | 'discovery' | 'end-to-end' | 'dashboard' | 'timeline' | 'planning' | 'flow' | 'workmap' | 'archive' | 'search'

export interface BoardViewEntry {
  id: BoardViewId
  label: string
  icon: LucideIcon
  active: boolean
  onSelect: () => void
}

export interface BoardViewsInput {
  board: Board | undefined
  showDashboard: boolean
  showTimeline: boolean
  showArchive: boolean
  showSearch: boolean
  showMetrics: boolean
  showPlanning: boolean
  showWorkMap: boolean
  showDiscovery: boolean
  showEndToEnd: boolean
  showBoards: boolean
  showToday: boolean
  showFiles: boolean
  showAdmin: boolean
  onShowBoard: () => void
  onShowDashboard: () => void
  onShowTimeline: () => void
  onShowPlanning: () => void
  onShowWorkMap: () => void
  onShowDiscovery: () => void
  onShowEndToEnd: () => void
  onShowMetrics: () => void
  onShowArchive: () => void
  onShowSearch: () => void
}

/**
 * The views of one board, in the order the wide bar shows them.
 *
 * A portfolio is read through its strategy map, so it has no Board, Dashboard, Timeline, Planning,
 * Flow or Archive of its own. A team board's Flow reads its own cards flows; a program board's
 * Flow compares the workflows it links. Search reads the board's own live work, whatever kind of
 * board it is.
 */
export function boardViews(input: BoardViewsInput): BoardViewEntry[] {
  const portfolio = isPortfolio(input.board)
  // The Board view is the board itself, so it is current when no view sits over it — and not while
  // the workspace or Admin is open, because neither is a board.
  const boardActive = isBoardSurface(input)
  const views: BoardViewEntry[] = []
  if (!portfolio) {
    views.push(
      { id: 'discovery', label: 'Discovery', icon: Lightbulb, active: input.showDiscovery, onSelect: input.onShowDiscovery },
      { id: 'board', label: 'Delivery', icon: Rocket, active: boardActive, onSelect: input.onShowBoard },
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, active: input.showDashboard, onSelect: input.onShowDashboard },
      { id: 'timeline', label: 'Timeline', icon: ChartNoAxesGantt, active: input.showTimeline, onSelect: input.onShowTimeline },
      { id: 'planning', label: 'Planning', icon: CalendarRange, active: input.showPlanning, onSelect: input.onShowPlanning },
    )
  }
  if (!portfolio) views.push({ id: 'flow', label: 'Flow', icon: TrendingUp, active: input.showMetrics, onSelect: input.onShowMetrics })
  // A team's Work map connects its initiatives and people (plus cross-team dependencies); a
  // program's Work map connects teams to the program's own initiatives. A portfolio has neither.
  if (!portfolio && (input.board?.band === 'team' || input.board?.band === 'program')) {
    views.push({ id: 'workmap', label: 'Work map', icon: Waypoints, active: input.showWorkMap, onSelect: input.onShowWorkMap })
  }
  if (!portfolio) views.push({ id: 'archive', label: 'Archive', icon: Archive, active: input.showArchive, onSelect: input.onShowArchive })
  views.push({ id: 'search', label: 'Search', icon: Search, active: input.showSearch, onSelect: input.onShowSearch })
  return views
}

/** The view bar holds five: more than that and a label no longer fits under its icon. */
export const VIEW_BAR_LIMIT = 5

/**
 * Which views stand in the view bar and which go under More.
 *
 * Archive is a place a person visits, not one they move between, so it is always under More; the
 * rest fill the bar in order up to five. A bar of one is not a choice between views, so a board with
 * fewer than two leaves all of them to More and shows no bar.
 */
export function viewBarSplit(views: BoardViewEntry[]): { bar: BoardViewEntry[]; more: BoardViewEntry[] } {
  const candidates = views.filter((view) => view.id !== 'archive')
  const bar = candidates.length >= 2 ? candidates.slice(0, VIEW_BAR_LIMIT) : []
  return { bar, more: views.filter((view) => !bar.includes(view)) }
}
