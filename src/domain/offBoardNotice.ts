import { boundaryEntries } from './boundary'
import { boardInitiatives } from './board'
import type { Graph } from './derive'
import type { Board, BoardFlow, IssueType } from './types'

/**
 * How the drawer should explain a card that is not on the board in front of the reader.
 *
 * A card can reach the drawer in four ways besides its own board: through a program board's
 * linked workflow, as an external dependency in the boundary band, from a non-board view, or
 * from somewhere that does not show the card at all. The notice says which one applies instead of
 * assuming every off-board card is hidden from the current view.
 */
export type OffBoardContext = 'away' | 'linked' | 'boundary' | 'not-shown'

export function offBoardContext(
  graph: Graph,
  boards: Board[],
  flows: BoardFlow[],
  issueTypes: IssueType[],
  viewedBoardId: string,
  itemId: string,
  boardSurface: boolean,
): OffBoardContext {
  if (!boardSurface) return 'away'
  const item = graph.items.find((entry) => entry.id === itemId)
  const placement = graph.placements.find((entry) => entry.itemId === itemId)
  if (!item || !placement || placement.boardId === viewedBoardId) return 'not-shown'
  const viewedBoard = boards.find((board) => board.id === viewedBoardId)
  if (!viewedBoard) return 'not-shown'

  const lane = graph.lanes.find((entry) => entry.id === placement.laneId)
  const source = boards.find((board) => board.id === placement.boardId)
  const linked = lane
    ? (viewedBoard.linkedWorkflows ?? []).find(
        (link) => link.boardId === placement.boardId && link.flowId === lane.flowId,
      )
    : undefined
  const flow = linked ? flows.find((entry) => entry.id === linked.flowId && entry.boardId === linked.boardId) : undefined
  if (linked && flow && source && !source.archived && !item.archived) {
    const rendered =
      flow.kind === 'cards' || boardInitiatives(graph, placement.boardId, issueTypes).some((entry) => entry.id === itemId)
    if (rendered) return 'linked'
  }

  if (boundaryEntries(graph, viewedBoardId).some((entry) => entry.dependency.id === itemId)) return 'boundary'
  return 'not-shown'
}
