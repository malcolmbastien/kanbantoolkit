/**
 * One reading of "what is wrong with this card", with where each answer came from.
 *
 * The card face, the drawer and the dashboard all show warnings, and each used to assemble them
 * itself: the card's own rules from `attentionSignals`, an initiative's rules from
 * `initiativeHealth`, and the parent findings that name a child by walking the lineage in the
 * drawer. Three compositions of the same facts can drift. This module is the composition: every
 * row carries `provenance` — `own`, `parent` or `below` — and the ids it is about, so a surface
 * can decide what to draw without deciding what is true.
 *
 * The rules themselves are not restated. `attentionSignals` owns a card's own facts and
 * `initiativeHealth` owns the rollup above; these adapters keep their words, tones and item lists.
 */

import type { Graph } from './derive'
import { lineageOf } from './derive'
import type { Stage } from './types'
import type { Item } from './types'
import type { AttentionSignal } from './attention'
import { attentionSignals } from './attention'
import { initiativeHealth, isOwnHealthFlag } from './health'
import { buildBoardModel, type BoardModel } from './boardModel'
import type { WarningReference } from './warningText'

/** Where a warning was found: on the card, on an ancestor, or in the work below an initiative. */
export type WarningProvenance = 'own' | 'parent' | 'below'

export interface ProvenanceWarning {
  key: string
  label: string
  why: string
  tone: 'risk' | 'watch'
  provenance: WarningProvenance
  /** Items named in the reason, so a surface can open them directly. */
  refs?: WarningReference[]
  /** The cards the rule found, when it names particular ones. */
  itemIds?: string[]
  /** For `parent`: the ancestor that raised it. */
  parent?: Item
}

/** A finding raised by an ancestor about this card. */
export interface ParentWarning extends ProvenanceWarning {
  provenance: 'parent'
  parent: Item
}

/** A card's own rules, as provenance rows. */
export function ownWarningRows(
  item: Item,
  stage: Stage,
  age: number | undefined,
  now: number,
  graph: Graph,
): ProvenanceWarning[] {
  return attentionSignals(item, stage, age, now, graph).map((signal: AttentionSignal) => ({
    key: signal.key,
    label: signal.label,
    why: signal.why,
    tone: signal.tone,
    ...(signal.refs ? { refs: signal.refs } : {}),
    provenance: 'own' as const,
  }))
}

/** The rules an initiative's work below raises, as provenance rows. */
export function belowWarningRows(
  initiativeId: string,
  graph: Graph,
  now = Date.now(),
  model?: BoardModel,
): ProvenanceWarning[] {
  return initiativeHealth(initiativeId, graph, now, model ?? buildBoardModel(graph))
    .flags.filter((flag) => !isOwnHealthFlag(flag.flag))
    .map((flag) => ({
      key: flag.flag,
      label: flag.label,
      why: flag.why,
      tone: flag.tone,
      provenance: 'below' as const,
      ...(flag.refs ? { refs: flag.refs } : {}),
      ...(flag.items ? { itemIds: flag.items } : {}),
    }))
}

/**
 * The parent initiatives' findings that name this card.
 *
 * The nearest ancestor that raises a rule wins: the same warning is not repeated for every
 * committed initiative above it. A rule the card already carries itself (blocked, waiting, late
 * start, unowned) is not repeated here — `ownKeys` is the card's own reading, so the two surfaces
 * cannot say the same thing twice in different words.
 */
export function parentWarningRows(
  item: Item,
  graph: Graph,
  initiativeTypeId: string | undefined,
  now = Date.now(),
  ownKeys: ReadonlySet<string> = new Set(),
  model?: BoardModel,
): ParentWarning[] {
  const board = model ?? buildBoardModel(graph)
  const seen = new Set<string>()
  const rows: ParentWarning[] = []
  for (const ancestor of lineageOf(item.id, graph).slice(0, -1).reverse()) {
    if (ancestor.typeId !== initiativeTypeId) continue
    for (const flag of initiativeHealth(ancestor.id, graph, now, board).flags) {
      if (isOwnHealthFlag(flag.flag) || !flag.items?.includes(item.id) || seen.has(flag.flag)) continue
      if (flag.flag === 'blocked' && ownKeys.has('blocked')) continue
      if (flag.flag === 'waiting' && ownKeys.has('waiting')) continue
      if (flag.flag === 'lateStart' && ownKeys.has('lateStart')) continue
      if (flag.flag === 'unowned' && ownKeys.has('unassigned')) continue
      if (flag.flag === 'overdue' && ownKeys.has('overdue')) continue
      if (flag.flag === 'dueBeforeTarget' && ownKeys.has('dueBeforeTarget')) continue
      seen.add(flag.flag)
      // The uncommitted flag's health words look downwards ("N cards below…"); on the card
      // they name, that perspective is backwards, so it is restated from this card's side:
      // its initiative has committed past Backlog, and this card has not followed yet.
      const fromCard = flag.flag === 'uncommitted'
      rows.push({
        key: `parent-${ancestor.id}-${flag.flag}`,
        parent: ancestor,
        label: fromCard ? 'Still in Backlog' : flag.label,
        why: fromCard ? "This card's initiative is committed, so this card should be too." : flag.why,
        tone: flag.tone,
        provenance: 'parent',
        ...(!fromCard && flag.refs ? { refs: flag.refs } : {}),
        ...(flag.items ? { itemIds: flag.items } : {}),
      })
    }
  }
  return rows
}

/** The own and parent readings together, which is what a card face composes. */
export function cardWarningRows(
  item: Item,
  values: { stage: Stage; age?: number; now?: number; ownKeys?: ReadonlySet<string>; initiativeTypeId?: string },
  graph: Graph,
  model?: BoardModel,
): ProvenanceWarning[] {
  const now = values.now ?? Date.now()
  return [
    ...ownWarningRows(item, values.stage, values.age, now, graph),
    ...parentWarningRows(item, graph, values.initiativeTypeId, now, values.ownKeys, model),
  ]
}

/** The signal keys a set of rows carries, for the "already said it" check. */
export const warningKeys = (rows: readonly ProvenanceWarning[]): Set<string> => new Set(rows.map((row) => row.key))
