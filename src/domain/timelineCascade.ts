import type { RollupBucket } from './derive'
import { addScheduleDays, applySchedulePatch, type ScheduleDates, type SchedulePatch } from './timelineSchedule'
import { isoOfDayNumber, scheduledWindow } from './timelineScheduling'
import { nextWorkingDay, type TimelineCalendar } from './timelineCalendar'

/**
 * Opt-in rescheduling of unstarted dependents when a blocker moves.
 *
 * Backlog and not-started dependents shift forward just enough to satisfy the next-day boundary;
 * in-progress and done work stays where it is and is reported as a conflict. Due dates stay
 * untouched. The caller previews `changes` and commits them as one `setSchedule` batch, so the
 * whole cascade is validated and logged together — or refused together.
 */
export interface CascadeTask {
  id: string
  bucket: RollupBucket
  targetStartDate?: string
  targetEndDate?: string
}

export interface CascadeLink {
  id: string
  from: string
  to: string
}

export interface CascadeMoved {
  id: string
  patch: SchedulePatch
}

export interface CascadeChange {
  id: string
  patch: SchedulePatch
  reason: 'moved' | 'dependent'
}

export interface CascadeConflict {
  linkId: string
  blockerId: string
  dependentId: string
  blockerEnd: string
  dependentStart: string
}

export interface CascadeResult {
  changes: CascadeChange[]
  conflicts: CascadeConflict[]
  fixedIds: string[]
  missingIds: string[]
  cycle: boolean
}

const unstarted = (bucket: RollupBucket): boolean => bucket === 'backlog' || bucket === 'notStarted' || bucket === 'committed'

const shiftDates = (dates: ScheduleDates, days: number): ScheduleDates => ({
  ...dates,
  ...(dates.targetStartDate ? { targetStartDate: addScheduleDays(dates.targetStartDate, days) } : {}),
  ...(dates.targetEndDate ? { targetEndDate: addScheduleDays(dates.targetEndDate, days) } : {}),
})

const targetOf = (dates: ScheduleDates | undefined): ScheduleDates => ({
  targetStartDate: dates?.targetStartDate,
  targetEndDate: dates?.targetEndDate,
})

export function cascadeTimelineSchedule(
  tasks: readonly CascadeTask[],
  links: readonly CascadeLink[],
  moved: readonly CascadeMoved[],
  calendar: TimelineCalendar = 'calendar',
): CascadeResult {
  const taskById = new Map(tasks.map((task) => [task.id, task] as const))
  const original = new Map<string, ScheduleDates>()
  const dates = new Map<string, ScheduleDates>()
  for (const task of tasks) {
    const value = targetOf(task)
    original.set(task.id, value)
    dates.set(task.id, { ...value })
  }

  const movedIds = new Set<string>()
  for (const change of moved) {
    if (!taskById.has(change.id)) continue
    const next = applySchedulePatch(dates.get(change.id) ?? {}, change.patch)
    const nextTarget = targetOf(next)
    const before = dates.get(change.id)!
    if (nextTarget.targetStartDate !== before.targetStartDate || nextTarget.targetEndDate !== before.targetEndDate) {
      dates.set(change.id, nextTarget)
      movedIds.add(change.id)
    }
  }

  const windows = new Map<string, { start: number; end: number }>()
  const missingIds: string[] = []
  for (const task of tasks) {
    const window = scheduledWindow(dates.get(task.id) ?? {})
    if (window) windows.set(task.id, window)
    else missingIds.push(task.id)
  }

  const outgoing = new Map<string, CascadeLink[]>()
  const incoming = new Map<string, CascadeLink[]>()
  const validLinks: CascadeLink[] = []
  const seen = new Set<string>()
  for (const link of links) {
    if (seen.has(link.id) || link.from === link.to || !windows.has(link.from) || !windows.has(link.to)) continue
    seen.add(link.id)
    validLinks.push(link)
    const fromList = outgoing.get(link.from)
    if (fromList) fromList.push(link)
    else outgoing.set(link.from, [link])
    const toList = incoming.get(link.to)
    if (toList) toList.push(link)
    else incoming.set(link.to, [link])
  }

  const indegree = new Map<string, number>()
  for (const id of windows.keys()) indegree.set(id, incoming.get(id)?.length ?? 0)
  const queue = tasks.filter((task) => windows.has(task.id) && indegree.get(task.id) === 0).map((task) => task.id)
  const order: string[] = []
  while (queue.length > 0) {
    const id = queue.shift()!
    order.push(id)
    for (const link of outgoing.get(id) ?? []) {
      const next = (indegree.get(link.to) ?? 0) - 1
      indegree.set(link.to, next)
      if (next === 0) queue.push(link.to)
    }
  }

  const changes: CascadeChange[] = []
  const conflicts: CascadeConflict[] = []
  const fixedIds = new Set<string>()
  if (order.length !== windows.size) {
    // A cycle is refused by canDepend; if one reaches this pure function, keep only the explicit move.
    for (const id of movedIds) {
      const before = original.get(id)!
      const after = dates.get(id)!
      const patch: SchedulePatch = {}
      if (before.targetStartDate !== after.targetStartDate) patch.targetStartDate = after.targetStartDate
      if (before.targetEndDate !== after.targetEndDate) patch.targetEndDate = after.targetEndDate
      if (Object.keys(patch).length > 0) changes.push({ id, patch, reason: 'moved' })
    }
    return { changes, conflicts, fixedIds: [], missingIds, cycle: true }
  }

  for (const id of order) {
    const blockerWindow = windows.get(id)!
    const finishExclusive = blockerWindow.end + 1
    const nextStart = nextWorkingDay(finishExclusive, calendar)
    for (const link of outgoing.get(id) ?? []) {
      const dependentWindow = windows.get(link.to)!
      if (dependentWindow.start >= nextStart) continue
      const dependent = taskById.get(link.to)!
      if (unstarted(dependent.bucket)) {
        const delta = nextStart - dependentWindow.start
        const shifted = shiftDates(dates.get(link.to)!, delta)
        dates.set(link.to, shifted)
        const nextWindow = scheduledWindow(shifted)
        if (nextWindow) windows.set(link.to, nextWindow)
      } else {
        fixedIds.add(link.to)
        conflicts.push({
          linkId: link.id,
          blockerId: id,
          dependentId: link.to,
          blockerEnd: isoOfDayNumber(blockerWindow.end),
          dependentStart: isoOfDayNumber(dependentWindow.start),
        })
      }
    }
  }

  for (const task of tasks) {
    const before = original.get(task.id)!
    const after = dates.get(task.id)!
    const patch: SchedulePatch = {}
    if (before.targetStartDate !== after.targetStartDate) patch.targetStartDate = after.targetStartDate
    if (before.targetEndDate !== after.targetEndDate) patch.targetEndDate = after.targetEndDate
    if (Object.keys(patch).length === 0) continue
    changes.push({ id: task.id, patch, reason: movedIds.has(task.id) ? 'moved' : 'dependent' })
  }

  return { changes, conflicts, fixedIds: [...fixedIds], missingIds, cycle: false }
}
