import { progressLeaves, type Graph } from './derive'
import { buildBoardModel, type BoardModel } from './boardModel'
import type { Item } from './types'
import { isOverdue, parseDay, STALE_AFTER_DAYS } from './filters'
import { dueBeforeTarget, dueBeforeTargetWarning, dueDay, dueState, lateStartDay } from './due'
import { quoted, waitsOnPhrase, type WarningReference } from './warningText'

/**
 * Initiative health: the signals that say an initiative is in trouble, derived and never stored.
 *
 * Every rule reads state the model already keeps — the rollup, the blocked flags, the dependency
 * links, the arrival clock, the target window and the decomposition — so there is nothing to set,
 * nothing to keep up to date, and no way for the badge to disagree with the board it describes.
 * A rule that cannot be read from what the app knows says nothing rather than guessing: an
 * initiative whose work carries no arrival stamp is not called stale, because an unknown last
 * movement is not the same as no movement.
 *
 * The flags below the initiative (`blocked`, `waiting`, `cancelled`, `stale`, `unowned`,
 * `lateStart`, `outlasted`, `uncommitted`) and the warnings about the initiative itself
 * (`ownBlocked`, `ownOverdue`, `ownDueSoon`, `ownLateStart`, `ownDueBeforeTarget`) are one list, so
 * the side drawer's warning section and the dashboard's Health column cannot tell two stories. A
 * no-work initiative raises no rollup finding, but its own dates, blocker and promises still
 * speak. Items that depend on an initiative are a reading of those dependents, not a warning on
 * the initiative itself.
 */

export type HealthFlag =
  | 'blocked'
  | 'waiting'
  | 'cancelled'
  | 'stale'
  | 'unowned'
  | 'lateStart'
  | 'uncommitted'
  | 'outlasted'
  | 'ownBlocked'
  | 'overdue'
  | 'dueBeforeTarget'
  | 'ownOverdue'
  | 'ownDueSoon'
  | 'ownLateStart'
  | 'ownDueBeforeTarget'

/** Whether a flag is a warning about the initiative itself rather than the work below it. */
export const isOwnHealthFlag = (flag: HealthFlag): boolean => flag.startsWith('own')

export interface HealthFlagInfo {
  flag: HealthFlag
  /** The badge: two or three words, the number included. */
  label: string
  /** Why the rule raised it, in the rule's own words — the badge's title. */
  why: string
  tone: 'risk' | 'watch'
  /** Items named in the reason, so a surface can open them directly. */
  refs?: WarningReference[]
  /**
   * The items the rule found, where it found particular ones — what a surface needs to take a
   * reader *to* the work rather than only tell them it exists.
   *
   * Absent where the rule is about the shape of the whole subtree rather than about particular
   * cards (`stale`): listing the entire work below under "nothing has moved" would be a list of
   * everything, which is not navigation. The count in the label is always this list's length when
   * it is here, so a badge and the cards it points at can never disagree.
   */
  items?: string[]
}

export type HealthLevel = 'healthy' | 'watch' | 'atRisk'

export interface InitiativeHealth {
  level: HealthLevel
  /** Risks first, then what to watch. Empty means nothing was found. */
  flags: HealthFlagInfo[]
}

const DAY_MS = 86_400_000

/**
 * The health of one initiative, as the rules find it.
 *
 * The graph is read through a `BoardModel`, which indexes the descendants, rollups, stages and
 * dependencies once. Callers that already hold a model pass it; one that does not gets a model
 * built for this reading. The answers are the same as the per-rule scans they replace, which
 * `health.test.ts` checks against the derive functions.
 */
export function initiativeHealth(
  id: string,
  graph: Graph,
  now = Date.now(),
  model: BoardModel = buildBoardModel(graph),
): InitiativeHealth {
  const roll = model.rollup.get(id) ?? { total: 0, done: 0, inProgress: 0, committed: 0, notStarted: 0, uncommitted: 0, percent: 0, bucket: 'committed' as const }
  const open = (model.openDescendantIds.get(id) ?? [])
    .map((childId) => model.itemsById.get(childId))
    .filter((child): child is Item => Boolean(child))
  const item = model.itemsById.get(id)
  const flags: HealthFlagInfo[] = []
  const stageOf = (childId: string) => model.stage.get(childId)
  const openDependenciesOf = (childId: string) => model.openDependencies.get(childId)?.size ?? 0
  const blockerRefsOf = (childId: string): WarningReference[] =>
    [...(model.openDependencies.get(childId) ?? [])].map((depId) => ({
      id: depId,
      title: model.itemsById.get(depId)?.title ?? depId,
    }))
  const blockerTitlesOf = (childId: string): string[] => blockerRefsOf(childId).map((ref) => ref.title)
  const refOf = (entry: Item): WarningReference => ({ id: entry.id, title: entry.title })

  // A hard stop, and the one signal that is a person's own word rather than a derivation.
  const blocked = open.filter((child) => child.blocked === true)
  if (blocked.length > 0) {
    flags.push({
      flag: 'blocked',
      label: `${blocked.length} blocked`,
      why:
        blocked.length === 1
          ? blocked[0].blockedReason
            ? `${quoted(blocked[0].title)} below is blocked — ${blocked[0].blockedReason}`
            : `${quoted(blocked[0].title)} below is explicitly blocked`
          : `${blocked.length} cards below are explicitly blocked`,
      tone: 'risk',
      ...(blocked.length === 1 ? { refs: [refOf(blocked[0])] } : {}),
      items: blocked.map((i) => i.id),
    })
  }

  // Dependency risk: work below that waits on something still open.
  const waiting = open.filter((i) => openDependenciesOf(i.id) > 0)
  if (waiting.length > 0) {
    flags.push({
      flag: 'waiting',
      label: `${waiting.length} waiting`,
      why:
        waiting.length === 1
          ? `${quoted(waiting[0].title)} below ${waitsOnPhrase(blockerTitlesOf(waiting[0].id))}`
          : `${waiting.length} cards below wait on work that is not done`,
      tone: 'risk',
      ...(waiting.length === 1
        ? { refs: [refOf(waiting[0]), ...blockerRefsOf(waiting[0].id)] }
        : {}),
      items: waiting.map((i) => i.id),
    })
  }

  // The initiative's own state and promises: the drawer's top warning section and the dashboard's
  // Health column both read these, not a second copy assembled by one of them.
  const liveOwn = item !== undefined && !item.archived && roll.bucket !== 'done'
  if (liveOwn) {
    if (item.blocked) {
      flags.push({
        flag: 'ownBlocked',
        label: 'Blocked',
        why: item.blockedReason ? `Blocked — ${item.blockedReason}` : 'It is explicitly blocked',
        tone: 'risk',
      })
    }
    if (isOverdue(item, false, now)) {
      flags.push({
        flag: 'ownOverdue',
        label: 'Overdue',
        why: `This initiative's due date (${item.dueDate}) has passed`,
        tone: 'risk',
      })
    }
  }

  // A promise the work below has already missed. The same overdue rule a card carries on its own
  // face, rolled up to the outcome that promised it, with the item named when there is one.
  const overdue = open.filter((child) => isOverdue(child, false, now))
  if (overdue.length > 0) {
    flags.push({
      flag: 'overdue',
      label: overdue.length === 1 ? '1 overdue' : `${overdue.length} overdue`,
      why:
        overdue.length === 1
          ? `${quoted(overdue[0].title)} below is overdue — its due date (${overdue[0].dueDate}) has passed`
          : `${overdue.length} items below are past their due date`,
      tone: 'risk',
      ...(overdue.length === 1 ? { refs: [refOf(overdue[0])] } : {}),
      items: overdue.map((i) => i.id),
    })
  }

  // Cancelled delivery work is still in the hierarchy as history, but it is no longer part of
  // this initiative's progress. Say so quietly: a cancellation is a decision, not a fault.
  const cancelled = (model.discardedDescendantIds.get(id) ?? [])
    .map((childId) => model.itemsById.get(childId))
    .filter((child): child is Item => Boolean(child))
  if (cancelled.length > 0) {
    flags.push({
      flag: 'cancelled',
      label: `${cancelled.length} cancelled`,
      why:
        cancelled.length === 1
          ? `${quoted(cancelled[0].title)} below was cancelled and is not counted in progress`
          : `${cancelled.length} items below were cancelled and are not counted in progress`,
      tone: 'watch',
      ...(cancelled.length === 1 ? { refs: [refOf(cancelled[0])] } : {}),
      items: cancelled.map((i) => i.id),
    })
  }

  // Stale progress: committed work nothing has moved for longer than the staleness threshold —
  // the same threshold a card's own aging cue speaks at, so the surfaces agree on "too long".
  const committed = roll.bucket === 'committed' || roll.bucket === 'notStarted' || roll.bucket === 'inProgress'
  const newest = model.newestArrival.get(id)
  if (committed && newest !== undefined && now - newest >= STALE_AFTER_DAYS * DAY_MS) {
    const days = Math.floor((now - newest) / DAY_MS)
    flags.push({
      flag: 'stale',
      label: `Stale ${days}d`,
      why: `Nothing below it has moved for ${days} days`,
      tone: 'watch',
    })
  }

  // Uncovered work: work under way below that nobody owns. Not Started is still a plan and
  // Backlog is inventory, so neither needs an owner yet.
  const unowned = open.filter((i) => stageOf(i.id) === 'inProgress' && (i.assignees ?? []).length === 0)
  if (unowned.length > 0) {
    flags.push({
      flag: 'unowned',
      label: `${unowned.length} unowned`,
      why:
        unowned.length === 1
          ? `${quoted(unowned[0].title)} below is in progress with no owner`
          : `${unowned.length} cards in progress below have no owner`,
      tone: 'watch',
      ...(unowned.length === 1 ? { refs: [refOf(unowned[0])] } : {}),
      items: unowned.map((i) => i.id),
    })
  }

  if (liveOwn) {
    const due = dueState(item.dueDate, false, now)
    if (due?.tone === 'soon') {
      flags.push({
        flag: 'ownDueSoon',
        label: 'Due soon',
        why:
          due.days === 0
            ? `Due today — ${dueDay(due.date)}`
            : `Due ${dueDay(due.date)} — in ${due.days} day${due.days === 1 ? '' : 's'}`,
        tone: 'watch',
      })
    }
    const lateOwn = lateStartDay(item.targetStartDate, roll.bucket, now)
    if (lateOwn) {
      flags.push({
        flag: 'ownLateStart',
        label: 'Late start',
        why: `Its planned start (${lateOwn}) passed and it has not started`,
        tone: 'watch',
      })
    }
    const early = dueBeforeTargetWarning({
      ...(item.dueDate !== undefined ? { dueDate: item.dueDate } : {}),
      ...(item.targetStartDate !== undefined ? { targetStartDate: item.targetStartDate } : {}),
      ...(item.targetEndDate !== undefined ? { targetEndDate: item.targetEndDate } : {}),
    })
    if (early) {
      flags.push({ flag: 'ownDueBeforeTarget', label: early.label, why: early.why, tone: early.tone })
    }
  }

  // The same promise-before-plan rule for the work below: a child's due date before its target is
  // the child's own warning, rolled up so the outcome that contains it can see it too.
  const earlyBelow = open.flatMap((child) => {
    const early = dueBeforeTarget(child.dueDate, child.targetStartDate, child.targetEndDate)
    return early ? [{ child, early }] : []
  })
  if (earlyBelow.length > 0) {
    const one = earlyBelow[0]
    flags.push({
      flag: 'dueBeforeTarget',
      label: earlyBelow.length === 1 ? '1 due before target' : `${earlyBelow.length} due before target`,
      why:
        earlyBelow.length === 1
          ? `${quoted(one.child.title)} below has a due date (${dueDay(one.child.dueDate!)}) before its planned ${one.early.finish ? 'finish' : 'start'} (${one.early.target})`
          : `${earlyBelow.length} items below have a due date before their planned target`,
      tone: 'watch',
      ...(earlyBelow.length === 1 ? { refs: [refOf(one.child)] } : {}),
      items: earlyBelow.map((entry) => entry.child.id),
    })
  }

  // A plan that slipped before the work began: a leaf's target start passed while its derived
  // stage still says it has not started. The rule is `lateStartDay`'s — the same one the board's
  // Needs attention and a card's own badge read — so a child cannot be late in one place and not
  // in the other. The initiative's own start is read there too; this is the work below it.
  const late = open.filter((i) => lateStartDay(i.targetStartDate, model.rollup.get(i.id)?.bucket, now) !== undefined)
  if (late.length > 0) {
    flags.push({
      flag: 'lateStart',
      label: late.length === 1 ? '1 late start' : `${late.length} late starts`,
      why:
        late.length === 1
          ? `${quoted(late[0].title)} below is past a planned start${late[0].targetStartDate ? ` (${dueDay(late[0].targetStartDate)})` : ''} that has not begun`
          : `${late.length} cards below are past a planned start that has not begun`,
      tone: 'watch',
      ...(late.length === 1 ? { refs: [refOf(late[0])] } : {}),
      items: late.map((i) => i.id),
    })
  }

  // The work below, against the plan the initiative itself carries: a card's target *end* after the
  // initiative's own. It is deliberately the window and not the due date — a promise is a day, and
  // two promises falling on different days is not an inconsistency; a plan that runs past the plan
  // above it is. A watch, never a block; an initiative with nothing below it raises nothing.
  const ownEnd = parseDay(item?.targetEndDate)?.getTime()
  if (ownEnd !== undefined) {
    const later = open.filter((i) => {
      const end = parseDay(i.targetEndDate)?.getTime()
      return end !== undefined && end > ownEnd
    })
    if (later.length > 0) {
      flags.push({
        flag: 'outlasted',
        label: `${later.length} ending later`,
        why:
          later.length === 1
            ? `${quoted(later[0].title)} below is planned to end after this initiative`
            : `${later.length} cards below are planned to end after this initiative`,
        tone: 'watch',
        ...(later.length === 1 ? { refs: [refOf(later[0])] } : {}),
        items: later.map((i) => i.id),
      })
    }
  }

  // The rollup anomaly the cards themselves already warn about: committed over uncommitted. The
  // list is taken rather than the count so the badge can point at the cards it means — the same
  // leaves, in the same order, that `rollupOf` counted.
  const backlog = committed ? progressLeaves(id, graph).filter((leaf) => stageOf(leaf.id) === 'backlog') : []
  if (backlog.length > 0) {
    flags.push({
      flag: 'uncommitted',
      label: `${backlog.length} backlog`,
      why:
        backlog.length === 1
          ? `${quoted(backlog[0].title)} below is still in Backlog while this initiative is committed`
          : `${backlog.length} cards below are still in Backlog while this initiative is committed`,
      tone: 'watch',
      ...(backlog.length === 1 ? { refs: [refOf(backlog[0])] } : {}),
      items: backlog.map((i) => i.id),
    })
  }

  const level: HealthLevel = flags.some((f) => f.tone === 'risk')
    ? 'atRisk'
    : flags.length > 0
      ? 'watch'
      : 'healthy'
  return { level, flags }
}

export const HEALTH_META: Record<HealthLevel, { label: string; chip: string }> = {
  atRisk: { label: 'At risk', chip: 'bg-rose-100 text-rose-700 ring-rose-300' },
  watch: { label: 'Watch', chip: 'bg-amber-100 text-amber-800 ring-amber-300' },
  healthy: { label: 'On track', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
}
