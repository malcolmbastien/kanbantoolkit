import type { Graph } from './derive'
import { discoveryFlow, flowLaneIds } from './flows'
import { effectiveStage, isDiscoveryStage } from './lanes'
import type { BoardFlow, DiscoveryStage, IssueType } from './types'

/** Live discovery options on one board, by stage, for the Workspace Home card reading. */
export interface DiscoverySummary {
  total: number
  stages: Record<DiscoveryStage, number>
}

const emptySummary = (): DiscoverySummary => ({
  total: 0,
  stages: { ideas: 0, explore: 0, readyToCommit: 0 },
})

/**
 * Count the board's live discovery options in its own discovery flow: unarchived, non-Sub-task
 * placements in a lane carrying a discovery stage. Delivery work and other boards' placements
 * contribute nothing, and nothing here is stored.
 */
export function boardDiscoverySummary(
  graph: Graph,
  boardId: string,
  issueTypes: IssueType[],
  flows: BoardFlow[],
): DiscoverySummary {
  const flow = discoveryFlow(flows, boardId)
  if (!flow) return emptySummary()
  const laneIds = flowLaneIds(graph.lanes, flow.id)
  const subtaskTypeId = issueTypes.find((type) => type.name === 'Sub-task')?.id
  const seen = new Set<string>()
  const summary = emptySummary()
  for (const placement of graph.placements) {
    if (placement.boardId !== boardId || !laneIds.has(placement.laneId) || seen.has(placement.itemId)) continue
    const item = graph.items.find((candidate) => candidate.id === placement.itemId)
    if (!item || item.archived || item.typeId === subtaskTypeId) continue
    const stage = effectiveStage(graph.lanes, placement.laneId)
    if (!isDiscoveryStage(stage)) continue
    seen.add(item.id)
    summary.total += 1
    summary.stages[stage] += 1
  }
  return summary
}
