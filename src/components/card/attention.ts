/**
 * The marks a compact card carries: the blocked card, blocked work below it, an initiative's
 * health flags, what it waits on, its own late sub-tasks, how long it has sat, and — on Mini —
 * its due date.
 *
 * One function, so Summary and Mini cannot invent a second warning vocabulary. It returns the
 * labels and reasons only; whether a level draws a badge, a triangle or a dot is the renderer's
 * choice (task 270).
 */

import { dueLabel, dueState, lateSubtasks } from '@/domain/due'
import type { HealthFlagInfo } from '@/domain/health'
import type { Item } from '@/domain/types'
import type { CardSummary } from '../Card'

export interface AttentionMark {
  label: string
  tone: 'risk' | 'watch'
  why?: string
}

export function cardAttention(
  item: Item,
  options: {
    complete: boolean
    summary: CardSummary
    flags?: HealthFlagInfo[]
    lateStart?: string
    blockedTone: 'detail' | 'aggregate'
    aged: boolean
    withDue: boolean
  },
): AttentionMark[] {
  const { complete, summary, flags, lateStart, blockedTone, aged, withDue } = options
  const found: AttentionMark[] = []
  if (item.blocked && !complete) {
    found.push({
      label: 'Blocked',
      tone: 'risk',
      why: item.blockedReason ? `Blocked: ${item.blockedReason}` : 'Blocked',
    })
  }
  if (!complete && !item.blocked && summary.blockedBelow > 0) {
    found.push({
      label: `${summary.blockedBelow} blocked below`,
      tone: blockedTone === 'aggregate' ? 'watch' : 'risk',
      why:
        blockedTone === 'aggregate'
          ? `${summary.blockedBelow} blocked below — rolled up from team cards`
          : `${summary.blockedBelow} blocked below`,
    })
  }
  if (!complete) {
    for (const flag of flags ?? []) found.push({ label: flag.label, tone: flag.tone, why: flag.why })
  }
  if (!complete && lateStart) {
    found.push({
      label: 'Late start',
      tone: 'watch',
      why: `Its planned start (${lateStart}) passed and it has not started`,
    })
  }
  // The card's own lines, in the same words the drawer's signal uses: an open sub-task past its
  // due day is a broken promise inside this card, and the face carries it even at Summary.
  if (!complete) {
    const late = lateSubtasks(item)
    if (late.length > 0) {
      found.push({
        label: `${late.length} late sub-task${late.length === 1 ? '' : 's'}`,
        tone: 'risk',
        why: `${late.length} open sub-task${late.length === 1 ? ' is' : 's are'} past ${late.length === 1 ? 'its' : 'their'} due date${late.length === 1 ? '' : 's'}`,
      })
    }
  }
  if (!complete && summary.unowned) {
    found.push({
      label: 'Unowned',
      tone: 'watch',
      why: 'It is in progress and nobody is assigned',
    })
  }
  if (aged) {
    found.push({
      label: `${summary.ageDays}d in lane`,
      tone: 'watch',
      why: `${summary.ageDays} days in this lane — work that has stopped moving`,
    })
  }
  if (withDue) {
    const due = dueState(item.dueDate, complete)
    if (due?.tone === 'overdue') found.push({ label: dueLabel(due), tone: 'risk' })
    else if (due?.tone === 'soon') found.push({ label: dueLabel(due), tone: 'watch' })
  }
  return [...new Map(found.map((entry) => [entry.label, entry])).values()]
}
