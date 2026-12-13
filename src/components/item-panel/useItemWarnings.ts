/**
 * The drawer's warnings: an initiative's health, a card's own rules, and the parent findings that
 * name the card.
 *
 * The words come from `initiativeHealth`, `attentionSignals` and `parentWarningRows`; this hook only
 * composes them once and memoizes the expensive part on the work rather than on a keystroke in the
 * description. Pulled out of `ItemPanel` so the drawer's render path is about the drawer.
 */

import { useMemo } from 'react'
import type { Graph } from '@/domain/derive'
import { buildBoardModel } from '@/domain/boardModel'
import { initiativeHealth } from '@/domain/health'
import { attentionSignals } from '@/domain/attention'
import { parentWarningRows } from '@/domain/warnings'
import { ageDays } from '@/domain/filters'
import { effectiveStage } from '@/domain/lanes'
import { dependentsOf } from '@/domain/derive'
import { dueBeforeTarget, dueDay } from '@/domain/due'
import type { Edge, Item, IssueType, Lane, Placement, Stage } from '@/domain/types'

export interface ItemWarningInput {
  graph: Graph
  item: Item
  isInitiative: boolean
  complete: boolean
  items: Item[]
  edges: Edge[]
  links: Graph['links']
  placements: Placement[]
  lanes: Lane[]
  issueTypes: IssueType[]
  initiativeTypeId?: string
  scopedStage: Stage
  stage: Stage
  boardPlacement?: Placement
  itemPlacements: Placement[]
  today: number
  now: number
}

export interface WarningRow {
  key: string
  label: string
  why: string
  tone: 'risk' | 'watch'
  cards: Item[]
}

/**
 * The item's own promise against its own plan: due before the planned finish (or the only planned
 * date), the plan would finish after the promise. The rule is `due.ts`'s — the same reading the
 * timeline's warning treatment uses — and the words are composed here like the dependents row
 * below, because this is a drawer reading: the dashboard's attention band and the card face keep
 * their existing vocabularies.
 */
function dueBeforeTargetWarning(item: Item): { key: 'dueBeforeTarget'; label: string; why: string; tone: 'watch' } | undefined {
  const early = dueBeforeTarget(item.dueDate, item.targetStartDate, item.targetEndDate)
  if (!early || !item.dueDate) return undefined
  return {
    key: 'dueBeforeTarget',
    label: 'Due before target',
    why: early.finish
      ? `Its due date (${dueDay(item.dueDate)}) falls before its planned finish (${early.target}) — the plan would finish after the promise`
      : `Its due date (${dueDay(item.dueDate)}) falls before its planned start (${early.target})`,
    tone: 'watch',
  }
}

export function useItemWarnings(input: ItemWarningInput) {
  const {
    graph,
    item,
    isInitiative,
    complete,
    items,
    edges,
    links,
    placements,
    lanes,
    issueTypes,
    initiativeTypeId,
    scopedStage,
    stage,
    boardPlacement,
    itemPlacements,
    today,
    now,
  } = input
  const healthModel = useMemo(
    () => buildBoardModel({ items, edges, links, placements, lanes }),
    [items, edges, links, placements, lanes],
  )

  const warnings = useMemo(() => {
    if (!isInitiative || item.archived || complete) return [] as WarningRow[]
    const g: Graph = { items, edges, links, placements, lanes }
    const rows: WarningRow[] = initiativeHealth(item.id, g, Date.now(), healthModel).flags.map((f) => ({
      key: f.flag as string,
      label: f.label,
      why: f.why,
      tone: f.tone,
      cards: (f.items ?? []).map((id) => items.find((i) => i.id === id)).filter((i): i is Item => Boolean(i)),
    }))
    const depending = dependentsOf(item.id, g).map((entry) => entry.dependent)
    if (depending.length > 0) {
      rows.push({
        key: 'dependents',
        label: `${depending.length} depend${depending.length === 1 ? 's' : ''} on it`,
        why: `${depending.length} item${depending.length === 1 ? '' : 's'} ${depending.length === 1 ? 'depends' : 'depend'} on this — if it slips, they are blocked`,
        tone: 'watch',
        cards: depending,
      })
    }
    // The initiative's own promise and its own blockage are facts about this outcome, not about the
    // work below it. Health names the children; the top warning section must not send the reader to
    // the due-date field to discover that the outcome itself is late.
    const ownPlacement = boardPlacement ?? placements.find((p) => p.itemId === item.id)
    const own = attentionSignals(item, scopedStage, ageDays(ownPlacement, Date.now()), Date.now(), g)
    for (const signal of own) {
      if (signal.key !== 'blocked' && signal.key !== 'overdue' && signal.key !== 'dueSoon' && signal.key !== 'lateStart') continue
      rows.push({ ...signal, key: `own-${signal.key}`, cards: [] })
    }
    const early = dueBeforeTargetWarning(item)
    if (early) rows.push({ ...early, key: `own-${early.key}`, cards: [] })
    return rows
  }, [isInitiative, item.id, item.archived, complete, items, edges, links, placements, lanes, issueTypes, today, scopedStage, boardPlacement, healthModel])

  const cardWarnings = (() => {
    if (isInitiative || item.archived || complete) return []
    const placement = boardPlacement ?? itemPlacements[0]
    const ownStage = placement ? effectiveStage(lanes, placement.laneId) ?? stage : stage
    const ownAge = ageDays(placement, now)
    const signals = attentionSignals(item, ownStage, ownAge, now, graph)
    const early = dueBeforeTargetWarning(item)
    return early ? [...signals, early] : signals
  })()
  const cardWarningKeys = cardWarnings.map((warning) => warning.key).join(',')

  const parentWarnings = useMemo(() => {
    if (isInitiative || item.archived || complete) return []
    const g: Graph = { items, edges, links, placements, lanes }
    const ownKeys = new Set(cardWarningKeys.split(',').filter(Boolean))
    return parentWarningRows(item, g, initiativeTypeId, Date.now(), ownKeys, healthModel)
  }, [isInitiative, item.id, item.archived, complete, cardWarningKeys, items, edges, links, placements, lanes, initiativeTypeId, healthModel])

  return { warnings, cardWarnings, cardWarningKeys, parentWarnings }
}
