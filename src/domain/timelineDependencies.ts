import type { TimelineBar } from './timelineLayout'
import type { ItemLink } from './types'

/**
 * The dependencies a timeline can draw: wait-for links whose blocker and dependent both have a
 * bar in the visible layout. The link direction is the model's own — blocker → dependent.
 *
 * A date conflict is a timeline reading, not a new dependency state: the dependent's target
 * start is before its blocker's target finish. Due dates are promises and never schedule
 * constraints, so they are not considered here.
 */
export interface TimelineDependency {
  id: string
  /** The blocker — the item that must finish first. */
  fromId: string
  /** The dependent — the item that waits. */
  toId: string
  /** True when the dependent's target start falls before the blocker's target finish. */
  conflict: boolean
}

/** The last day offset a blocker occupies, as an exclusive boundary. */
function finishOf(bar: TimelineBar): number {
  // A milestone is a single day; a span's `end` is already one past its last included day.
  return bar.kind === 'milestone' ? bar.start + 1 : bar.end
}

export function timelineDependencies(
  bars: readonly TimelineBar[],
  links: readonly ItemLink[],
): TimelineDependency[] {
  const byId = new Map(bars.map((bar) => [bar.id, bar] as const))
  const out: TimelineDependency[] = []
  for (const link of links) {
    const blocker = byId.get(link.from)
    const dependent = byId.get(link.to)
    if (!blocker || !dependent) continue
    out.push({
      id: link.id,
      fromId: link.from,
      toId: link.to,
      conflict: dependent.start < finishOf(blocker),
    })
  }
  return out
}

/** The SVG path for one dependency between two bar rows, in timeline pixels. */
export function timelineDependencyPath(
  blocker: TimelineBar,
  dependent: TimelineBar,
  dayPx: number,
  rowPx: number,
): { d: string; sx: number; sy: number; tx: number; ty: number } {
  const sx = (blocker.kind === 'milestone' ? blocker.start + 0.5 : blocker.end) * dayPx
  const sy = blocker.row * rowPx + rowPx / 2
  const tx = (dependent.kind === 'milestone' ? dependent.start + 0.5 : dependent.start) * dayPx
  const ty = dependent.row * rowPx + rowPx / 2
  // Forward links use a soft S-curve between the two rows. A violated/backward link loops outward
  // so it stays visible instead of collapsing into a straight line through the bars.
  const span = Math.max(24, Math.abs(tx - sx) * 0.45)
  const d =
    tx >= sx
      ? `M ${sx} ${sy} C ${sx + span} ${sy}, ${tx - span} ${ty}, ${tx} ${ty}`
      : `M ${sx} ${sy} C ${sx + span} ${sy}, ${sx + span} ${ty}, ${tx} ${ty}`
  return { d, sx, sy, tx, ty }
}
