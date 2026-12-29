import { decompositionChildren, progressLeaves, rollupOf, stageOf, type Graph } from './derive'
import { parseDay } from './filters'
import { isDeliveryWorkStage } from './lanes'
import type { StageMove } from './metrics'
import type { Item } from './types'

/**
 * The hierarchy reading an initiative's drawer shows above its children.
 *
 * It is the detailed reading of the progress bar: the rollup counts the leaves in four stages,
 * the planned envelope is over the leaves' own target dates — the plan, never the due date — and
 * the actual dates appear only when the move history says enough to know them. Nothing is stored,
 * guessed or inferred from a lane stamp. Risks and warnings live in the drawer's warning summary
 * and on the children themselves, not a second filter here.
 */

export interface HierarchyProgress {
  total: number
  done: number
  percent: number
  /** Committed delivery leaves that have not started. */
  committed: number
  /** @deprecated legacy Backlog leaves; kept at zero for discovery-excluded delivery trees. */
  backlog: number
  /** @deprecated compatibility alias for `committed`. */
  notStarted: number
  inProgress: number
}

export interface HierarchyPlan {
  ownStart?: string
  ownEnd?: string
  earliestStart?: string
  latestFinish?: string
  /** Leaves with a target start or a target end, and all leaves below the initiative. */
  dated: number
  total: number
}

export type ActualStatus = 'known' | 'notLoaded' | 'notStarted' | 'notRecorded' | 'notFinished' | 'noLeaves'

export interface HierarchyActual {
  /** The earliest commitment among the leaves, when the move history could be read. */
  start?: number
  startStatus: ActualStatus
  /** The latest resolved day, only when every leaf is done and every one has a resolved stamp. */
  finish?: number
  finishStatus: ActualStatus
}

export interface InitiativeHierarchyReading {
  progress: HierarchyProgress
  plan: HierarchyPlan
  actual: HierarchyActual
}

const dateKey = (date: string | undefined): number | undefined => {
  const parsed = parseDay(date)
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed.getTime() : undefined
}

/** The earliest or latest date in a list, keeping the original ISO string. */
function envelope(
  leaves: readonly Item[],
  field: 'targetStartDate' | 'targetEndDate',
  direction: 'earliest' | 'latest',
): string | undefined {
  let chosen: { date: string; at: number } | undefined
  for (const leaf of leaves) {
    const date = leaf[field]
    const at = dateKey(date)
    if (!date || at === undefined) continue
    if (
      !chosen ||
      (direction === 'earliest' ? at < chosen.at : at > chosen.at)
    ) {
      chosen = { date, at }
    }
  }
  return chosen?.date
}

/** The chapter below the leaves, read once and shared by the summary and the child list. */
export function initiativeHierarchyReading(
  item: Item,
  graph: Graph,
  _now: number,
  moves?: ReadonlyMap<string, readonly StageMove[]>,
): InitiativeHierarchyReading {
  const roll = rollupOf(item.id, graph)
  // An initiative with nothing below it is not a leaf of its own: its progress, envelope and
  // actual dates are absent until work is added, rather than a misleading 100% of itself.
  const hasLeaves = decompositionChildren(item.id, graph.edges).length > 0
  const leaves = hasLeaves ? progressLeaves(item.id, graph) : []

  const progress: HierarchyProgress = hasLeaves
    ? {
        total: roll.total,
        done: roll.done,
        percent: roll.percent,
        committed: roll.committed,
        backlog: roll.uncommitted,
        notStarted: roll.notStarted,
        inProgress: roll.inProgress,
      }
    : { total: 0, done: 0, percent: 0, committed: 0, backlog: 0, notStarted: 0, inProgress: 0 }

  const earliestStart = envelope(leaves, 'targetStartDate', 'earliest')
  const latestFinish = envelope(leaves, 'targetEndDate', 'latest')
  const plan: HierarchyPlan = {
    ...(item.targetStartDate ? { ownStart: item.targetStartDate } : {}),
    ...(item.targetEndDate ? { ownEnd: item.targetEndDate } : {}),
    ...(earliestStart ? { earliestStart } : {}),
    ...(latestFinish ? { latestFinish } : {}),
    dated: leaves.filter((leaf) => dateKey(leaf.targetStartDate) !== undefined || dateKey(leaf.targetEndDate) !== undefined).length,
    total: leaves.length,
  }

  // Actual dates are optional and honest: a missing move read says "not loaded"; a leaf that
  // never left Backlog has not started; a leaf that started without a recorded move says so.
  let start: number | undefined
  if (moves) {
    for (const leaf of leaves) {
      const commitment = (moves.get(leaf.id) ?? []).find((move) => isDeliveryWorkStage(move.to))
      if (commitment && (start === undefined || commitment.at < start)) start = commitment.at
    }
  }
  const anyStarted = leaves.some((leaf) => {
    const stage = stageOf(leaf.id, graph)
    return stage === 'inProgress' || stage === 'done'
  })
  const startStatus: ActualStatus =
    leaves.length === 0
      ? 'noLeaves'
      : moves === undefined
        ? 'notLoaded'
        : start !== undefined
          ? 'known'
          : anyStarted
            ? 'notRecorded'
            : 'notStarted'

  const allDone = leaves.length > 0 && roll.done === leaves.length
  const resolved = leaves.map((leaf) => leaf.resolvedAt).filter((at): at is number => typeof at === 'number')
  const finish = allDone && resolved.length === leaves.length ? Math.max(...resolved) : undefined
  const finishStatus: ActualStatus =
    leaves.length === 0
      ? 'noLeaves'
      : !allDone
        ? 'notFinished'
        : finish !== undefined
          ? 'known'
          : 'notRecorded'

  return {
    progress,
    plan,
    actual: {
      ...(start !== undefined ? { start } : {}),
      startStatus,
      ...(finish !== undefined ? { finish } : {}),
      finishStatus,
    },
  }
}
