/**
 * The geometry a cycle-time scatter needs, apart from the SVG that draws it.
 *
 * The component used to read the sample, choose the axis and group the percentile lines inline, so
 * the only way to check them was through a browser. This is the same arithmetic as a pure reading.
 */
import { percentile, sampleStats, type ScatterPoint } from './metrics'

const DAY_MS = 86_400_000
export const MAX_SCATTER_POINTS = 400

export interface ScatterLine {
  label: string
  value: number
  service: boolean
}

export interface ScatterReading {
  /** The points actually drawn: the last 400 when the sample is larger. */
  shown: ScatterPoint[]
  /** How many points sit above the axis cap, for the note beneath the chart. */
  above: number
  cap: number
  from: number
  to: number
  stats: ReturnType<typeof sampleStats>
  lines: ScatterLine[]
}

const shareLabel = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`

export function scatterReading(
  points: ScatterPoint[],
  since: number | undefined,
  service: { share: number; days: number } | undefined,
  now = Date.now(),
): ScatterReading {
  const stats = sampleStats(points.map((point) => point.cycle))
  const cap = Math.max(1, Math.ceil(percentile(points.map((point) => point.cycle), 98) ?? 1))
  const shown = points.length > MAX_SCATTER_POINTS ? points.slice(-MAX_SCATTER_POINTS) : points
  const above = points.filter((point) => point.cycle > cap).length
  const latest = points[points.length - 1].resolvedAt
  const from = Math.min(since ?? points[0].resolvedAt, latest - DAY_MS)
  const to = Math.max(now, latest, from + DAY_MS)
  const lines: ScatterLine[] = service
    ? [
        ...(stats.p50 !== undefined && service.share !== 50
          ? [{ label: 'p50', value: stats.p50, service: false }]
          : []),
        { label: shareLabel(service.share), value: service.days, service: true },
      ]
    : [
        { label: 'p50', value: stats.p50 },
        { label: 'p85', value: stats.p85 },
        { label: 'p95', value: stats.p95 },
      ].flatMap((line) => (line.value === undefined ? [] : [{ ...line, value: line.value, service: false }]))
  return { shown, above, cap, from, to, stats, lines }
}

/**
 * The box the scatter is drawn in, in its own units.
 *
 * A wide window draws one fixed frame and lets the browser scale it into whatever width the panel
 * has. A phone cannot afford that: 720 units squeezed into 330 px draws the axis labels at four
 * pixels. So a narrow chart gets a frame of its own, as wide as the room it has, drawn one unit to
 * one CSS pixel — which is what lets the labels be 11 px as drawn, not as written. Its dots stay the
 * size they were; each answers a press over a circle 24 px across, because a finger is not a cursor.
 */
export interface ScatterFrame {
  width: number
  height: number
  plot: { left: number; right: number; top: number; bottom: number }
  /** The labels' size, in the frame's units. */
  fontSize: number
  /** The radius a dot is drawn at. */
  dot: number
  /** The radius a dot answers a press over, when that is larger than the dot. */
  hit?: number
}

export const WIDE_SCATTER_FRAME: ScatterFrame = {
  width: 720,
  height: 260,
  plot: { left: 42, right: 700, top: 14, bottom: 218 },
  fontSize: 9,
  dot: 3.5,
}

/** The smallest plot a narrow frame draws: below it, the date labels at its two ends would meet. */
const NARROW_PLOT_MIN = 160
const NARROW_FONT = 11

/** The frame for a chart `width` CSS px wide, or the wide chart's own when no width is given. */
export function scatterFrame(width?: number): ScatterFrame {
  if (width === undefined) return WIDE_SCATTER_FRAME
  const left = 40
  const right = Math.max(Math.floor(width) - 10, left + NARROW_PLOT_MIN)
  const height = 240
  return {
    width: right + 10,
    height,
    // The top leaves a label's height for the percentile line that sits on the axis cap, and the foot
    // leaves one for the two dates under the plot.
    plot: { left, right, top: NARROW_FONT + 6, bottom: height - NARROW_FONT - 10 },
    fontSize: NARROW_FONT,
    dot: WIDE_SCATTER_FRAME.dot,
    hit: 12,
  }
}
