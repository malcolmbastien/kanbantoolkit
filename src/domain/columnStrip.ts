import { childrenOf, leavesUnder, topLevelLanes, wipState } from './lanes'
import type { Lane } from './types'

/**
 * The columns of one flow, as a strip names them on a handheld screen.
 *
 * A phone shows one column of a flow at a time, so the strip is how a reader knows where they are
 * and what else there is. It lists what the eye pages through — the flow's *leaf columns*, in the
 * board's order — not the lane tree: a column split in two is two places to look, and the column
 * above them is only their heading. Each entry carries the column's count and its limit, so a
 * breach is visible from any page of the flow.
 */
export interface StripColumn {
  /** The lane whose column this is — the `data-column-id` it is drawn with. */
  id: string
  /** The column's name; a sub-column is named by its path, `Parent › Child`. */
  name: string
  /** The cards in the column, the same number its header shows. */
  count: number
  limit: number | null
  state: 'ok' | 'at' | 'over'
}

export interface StripOptions {
  /** The column's load, read the way its header reads it. */
  countOf: (laneId: string) => number
  /**
   * The columns folded to a rail. A folded column is still listed — it is how a reader gets back to
   * it — but what is folded inside it is not.
   */
  collapsed?: Readonly<Record<string, boolean>>
  /**
   * How a split column is drawn. `tree` (the cards flows) follows the split: a split into columns
   * pages through its parts, a split into rows is one column. `leaves` (the initiatives flow) lays
   * every cell of a section split into columns side by side, however deep the split goes.
   */
  cells?: 'tree' | 'leaves'
  /** The limit a column answers to, when the flow decides it elsewhere. Defaults to its own. */
  limitOf?: (lane: Lane) => number | undefined
}

/**
 * Where the eye stops: a leaf, a folded column, or a column split into rows (its rows run down the
 * one column). Only a split into columns is more than one place.
 */
const stops = (lanes: Lane[], lane: Lane, collapsed: Readonly<Record<string, boolean>>) =>
  collapsed[lane.id] === true || (lane.orientation ?? 'columns') === 'rows' || childrenOf(lanes, lane.id).length === 0

/**
 * What a lane of a cards flow is to the strip, by the same rule `stripColumns` lists with:
 *
 * - `path` — the flow's root, or a split into columns the strip walks through to its parts;
 * - `column` — an entry of the strip: a page the flow snaps to, drawn with `data-column-id`;
 * - `inside` — within a column (a row of a rows-split, a split inside that row, what a folded
 *   column holds): part of its page, never a page of its own.
 */
export type StripRole = 'path' | 'column' | 'inside'

export function stripRole(lanes: Lane[], laneId: string, collapsed: Readonly<Record<string, boolean>> = {}): StripRole {
  const lane = lanes.find((l) => l.id === laneId)
  if (!lane) return 'inside'
  if (!lane.parentId) return 'path'
  if (stripRole(lanes, lane.parentId, collapsed) !== 'path') return 'inside'
  return stops(lanes, lane, collapsed) ? 'column' : 'path'
}

/** The leaf columns of a flow, in board order, with each one's count and WIP state. */
export function stripColumns(lanes: Lane[], flowId: string, options: StripOptions): StripColumn[] {
  const { countOf, collapsed = {}, cells = 'tree', limitOf = (lane: Lane) => lane.wipLimit } = options
  const out: StripColumn[] = []

  const add = (lane: Lane, path: string[]) => {
    const count = countOf(lane.id)
    const limit = limitOf(lane)
    const wip = wipState(count, limit)
    out.push({
      id: lane.id,
      name: path.filter(Boolean).join(' › '),
      count,
      limit: limit ?? null,
      state: wip ?? 'ok',
    })
  }

  const walk = (lane: Lane, path: string[]) => {
    const here = [...path, lane.name]
    if (stops(lanes, lane, collapsed)) {
      add(lane, here)
      return
    }
    for (const kid of childrenOf(lanes, lane.id)) walk(kid, here)
  }

  for (const top of topLevelLanes(lanes, flowId)) {
    if (cells === 'tree') {
      walk(top, [])
      continue
    }
    const leaves = leavesUnder(lanes, top.id)
    const side = leaves.length > 1 && (top.orientation ?? 'columns') === 'columns' && collapsed[top.id] !== true
    if (side) for (const leaf of leaves) add(leaf, [top.name, leaf.name])
    else add(top, [top.name])
  }
  return out
}

/**
 * The cells of a flow a card can be moved to, in board order, named the way the strip names its
 * columns (`Parent › Child`).
 *
 * Not the strip itself: the strip lists the pages a reader looks at, and a column split into rows is
 * one page holding several cells. A card is put in a cell, so a move names every leaf — what
 * `moveCard` takes — and a list of moves never offers a column that holds cells rather than cards.
 */
export function moveTargets(lanes: Lane[], flowId: string): Array<{ id: string; name: string }> {
  const out: Array<{ id: string; name: string }> = []
  const walk = (lane: Lane, path: string[]) => {
    const here = [...path, lane.name].filter(Boolean)
    const kids = childrenOf(lanes, lane.id)
    if (kids.length === 0) out.push({ id: lane.id, name: here.join(' › ') })
    else for (const kid of kids) walk(kid, here)
  }
  for (const top of topLevelLanes(lanes, flowId)) walk(top, [])
  return out
}
