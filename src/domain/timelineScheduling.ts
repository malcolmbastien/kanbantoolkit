import { isIsoDay } from './dates'
import {
  addWorkingDays,
  nextWorkingDay,
  workingDayDistance,
  workingDaysInWindow,
  type TimelineCalendar,
} from './timelineCalendar'

/**
 * Critical-path and slack arithmetic over the timeline's dated work.
 *
 * A task occupies every calendar day from its target start through its target end, inclusive; a
 * single target date is a one-day point whose wait boundary is the next day, matching the
 * timeline's date-conflict rule. Due dates are promises and never schedule constraints. A link
 * from blocker to dependent means the dependent may start no earlier than the day after the
 * blocker's last occupied day.
 *
 * Missing target dates are not invented: those tasks are reported in `missingIds`, links touching
 * them in `incompleteLinks`, and the pass covers the dated rest. The dependency graph is acyclic
 * by the product's `canDepend` rule; a cycle supplied by a caller returns `status: 'cycle'`.
 */

export interface SchedulingTask {
  id: string
  targetStartDate?: string
  targetEndDate?: string
}

export interface SchedulingLink {
  id: string
  /** Blocker. */
  from: string
  /** Dependent. */
  to: string
}

export interface ScheduledTask {
  id: string
  durationDays: number
  plannedStart: string
  plannedEnd: string
  earliestStart: string
  earliestEnd: string
  latestStart: string
  latestEnd: string
  totalFloat: number
  freeFloat: number
  critical: boolean
}

export interface SchedulingResult {
  status: 'ok' | 'cycle'
  tasks: ScheduledTask[]
  criticalIds: string[]
  criticalLinks: string[]
  missingIds: string[]
  incompleteLinks: SchedulingLink[]
}

const DAY_MS = 86_400_000

export function dayNumber(iso: string | undefined): number | undefined {
  if (!iso || !isIsoDay(iso)) return undefined
  const [year, month, day] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS)
}

export function isoOfDayNumber(day: number): string {
  const date = new Date(day * DAY_MS)
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

/** The inclusive target-day span of a task, or undefined when it has no valid target date. */
export function scheduledWindow(task: Pick<SchedulingTask, 'targetStartDate' | 'targetEndDate'>):
  | { start: number; end: number }
  | undefined {
  const s = dayNumber(task.targetStartDate)
  const e = dayNumber(task.targetEndDate)
  if (s === undefined && e === undefined) return undefined
  if (s !== undefined && e !== undefined) return { start: Math.min(s, e), end: Math.max(s, e) }
  const only = (s ?? e)!
  return { start: only, end: only }
}

interface Node {
  id: string
  index: number
  window: { start: number; end: number }
  duration: number
  outgoing: SchedulingLink[]
  incoming: SchedulingLink[]
}

function topoOrder(nodes: Map<string, Node>): string[] | null {
  const indegree = new Map<string, number>()
  for (const [id, node] of nodes) indegree.set(id, node.incoming.length)
  const queue = [...nodes.values()].filter((node) => indegree.get(node.id) === 0).map((node) => node.id)
  queue.sort((a, b) => (nodes.get(a)?.index ?? 0) - (nodes.get(b)?.index ?? 0))
  const order: string[] = []
  while (queue.length > 0) {
    const id = queue.shift()!
    order.push(id)
    for (const link of nodes.get(id)?.outgoing ?? []) {
      const next = indegree.get(link.to)! - 1
      indegree.set(link.to, next)
      if (next === 0) queue.push(link.to)
    }
  }
  return order.length === nodes.size ? order : null
}

export function timelineScheduling(
  tasks: readonly SchedulingTask[],
  links: readonly SchedulingLink[],
  calendar: TimelineCalendar = 'calendar',
): SchedulingResult {
  const nodes = new Map<string, Node>()
  const missingIds: string[] = []
  tasks.forEach((task, index) => {
    const window = scheduledWindow(task)
    if (!window) {
      missingIds.push(task.id)
      return
    }
    if (nodes.has(task.id)) return
    nodes.set(task.id, {
      id: task.id,
      index,
      window,
      duration: Math.max(1, workingDaysInWindow(window.start, window.end, calendar)),
      outgoing: [],
      incoming: [],
    })
  })

  const validLinks: SchedulingLink[] = []
  const incompleteLinks: SchedulingLink[] = []
  const seenLinkIds = new Set<string>()
  for (const link of links) {
    if (!nodes.has(link.from) || !nodes.has(link.to) || link.from === link.to) {
      incompleteLinks.push(link)
      continue
    }
    if (seenLinkIds.has(link.id)) continue
    seenLinkIds.add(link.id)
    validLinks.push(link)
    nodes.get(link.from)!.outgoing.push(link)
    nodes.get(link.to)!.incoming.push(link)
  }

  const order = topoOrder(nodes)
  if (!order) {
    return {
      status: 'cycle',
      tasks: [],
      criticalIds: [],
      criticalLinks: [],
      missingIds,
      incompleteLinks,
    }
  }

  const earliestStart = new Map<string, number>()
  const earliestEnd = new Map<string, number>()
  for (const id of order) {
    const node = nodes.get(id)!
    let start = nextWorkingDay(node.window.start, calendar)
    for (const link of node.incoming) {
      const predEnd = earliestEnd.get(link.from)
      if (predEnd !== undefined) start = Math.max(start, nextWorkingDay(predEnd + 1, calendar))
    }
    earliestStart.set(id, start)
    earliestEnd.set(id, addWorkingDays(start, node.duration - 1, calendar))
  }

  const projectEnd = Math.max(...earliestEnd.values())
  const latestStart = new Map<string, number>()
  const latestEnd = new Map<string, number>()
  for (const id of order.slice().reverse()) {
    const node = nodes.get(id)!
    let end = projectEnd
    for (const link of node.outgoing) {
      const succStart = latestStart.get(link.to)
      if (succStart !== undefined) end = Math.min(end, addWorkingDays(succStart, -1, calendar))
    }
    latestEnd.set(id, end)
    latestStart.set(id, addWorkingDays(end, -(node.duration - 1), calendar))
  }

  const scheduled: ScheduledTask[] = order.map((id) => {
    const node = nodes.get(id)!
    const es = earliestStart.get(id)!
    const ee = earliestEnd.get(id)!
    const ls = latestStart.get(id)!
    const le = latestEnd.get(id)!
    const totalFloat = workingDayDistance(es, ls, calendar)
    let free = workingDayDistance(ee, projectEnd, calendar)
    for (const link of node.outgoing) {
      const succ = earliestStart.get(link.to)
      if (succ !== undefined) free = Math.min(free, workingDayDistance(ee, succ, calendar) - 1)
    }
    return {
      id,
      durationDays: node.duration,
      plannedStart: isoOfDayNumber(node.window.start),
      plannedEnd: isoOfDayNumber(node.window.end),
      earliestStart: isoOfDayNumber(es),
      earliestEnd: isoOfDayNumber(ee),
      latestStart: isoOfDayNumber(ls),
      latestEnd: isoOfDayNumber(le),
      totalFloat,
      freeFloat: Math.max(0, free),
      critical: totalFloat === 0,
    }
  })

  const criticalIds = scheduled.filter((task) => task.critical).map((task) => task.id)
  const criticalLinks = validLinks
    .filter(
      (link) =>
        (earliestStart.get(link.to) ?? 0) ===
          nextWorkingDay((earliestEnd.get(link.from) ?? -2) + 1, calendar) &&
        (latestStart.get(link.to) ?? 0) === (earliestStart.get(link.to) ?? 0) &&
        (latestStart.get(link.from) ?? 0) === (earliestStart.get(link.from) ?? 0),
    )
    .map((link) => link.id)

  return {
    status: 'ok',
    tasks: scheduled,
    criticalIds,
    criticalLinks,
    missingIds,
    incompleteLinks,
  }
}
