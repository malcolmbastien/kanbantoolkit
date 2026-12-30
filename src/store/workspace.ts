/**
 * The workspace's own write helpers.
 *
 * These are the rules a change obeys before it reaches the store's actions: where a card lands,
 * what a content write bumps, which board sees an activity row, and what filing a subtree does.
 * They take the pieces they need — a `set`, a state, an item — and read the running store through
 * one bound handle, so the store's body is a list of actions rather than a thousand lines of
 * mechanics.
 */

import { effectiveStage, isDiscoveryStage, nextRank, placementsInOrder } from '@/domain/lanes'
import { movedEntry } from '@/domain/move'
import { decompositionParent, descendants, isComplete } from '@/domain/derive'
import { referencedUserIds } from '@/domain/references'
import { itemOnArchivedBoard } from '@/domain/archivedBoard'
import type { BoardActivityEvent, FlowState, Item, ItemLogEntry, Lane, Placement } from '@/domain/types'
import { postBoardActivity } from '@/lib/history'
import { uid as makeUid } from '@/lib/utils'
import type { Store } from '../store'
import { currentAuthor } from './author'
import { isBoardSurface } from './view'
import { storeApi } from './bind'
import { enqueue } from './sync'

export const uid = makeUid

/**
 * A move said out loud: the card's title and the lane's path, never an id — a message is read,
 * and an id read aloud is noise. Used by the announcer at the move seam, so the pointer, the menu,
 * the keyboard and the bulk bar all speak the same sentence.
 */
/**
 * Committed work over uncommitted work is a warning the app raises rather than a rule it enforces
 * (`uncommittedBelow`), and a move is what usually raises it. Read before and after, so only the
 * raising is announced — a warning that was already there is not news.
 */
export function raisedWarning(before: number, after: number): string {
  if (after <= before) return ''
  return ` Warning: ${after} item${after === 1 ? '' : 's'} below ${after === 1 ? 'is' : 'are'} still in Backlog.`
}

/**
 * Fold one board event into the activity stream: coalesce a card update with the previous update
 * for the same card, board and actor inside a short window, keeping the earlier event's id so a
 * server retry updates the same row. Pure, so the move and place paths can include the new stream
 * in the same store write as the placement instead of causing a second render and persist.
 */
export function mergeBoardActivity(
  current: BoardActivityEvent[],
  event: BoardActivityEvent,
): { next: BoardActivityEvent[]; written: BoardActivityEvent } {
  const previous =
    event.kind === 'card.updated'
      ? [...current].reverse().find(
          (entry) =>
            entry.kind === 'card.updated' &&
            entry.boardId === event.boardId &&
            entry.itemId === event.itemId &&
            entry.actorId === event.actorId &&
            event.at - entry.at < 30_000,
        )
      : undefined
  const written = previous ? { ...event, id: previous.id } : event
  const next = previous
    ? current.map((entry) => (entry.id === previous.id ? written : entry))
    : [...current, written]
  return { next, written }
}

/**
 * Put a card at a position in a lane: before a card, after a card, or at the end. The lane
 * is renumbered to a clean 0..n-1 as it lands, so a lane that predates rank ends up ordered
 * rather than keeping whatever numbers happened to be there.
 */
export function placeCard(
  set: (partial: Partial<Store>) => void,
  state: Store,
  moving: Placement,
  laneId: string,
  atOf: (ordered: Placement[]) => number,
  { stampDone = true, record = true }: { stampDone?: boolean; record?: boolean } = {},
) {
  // An archived board is read-only: a placement cannot be made or repositioned on it.
  const targetBoard = state.lanes.find((lane) => lane.id === laneId)?.boardId ?? moving.boardId
  if (
    state.boards.some((board) => board.archived && board.id === moving.boardId) ||
    state.boards.some((board) => board.archived && board.id === targetBoard)
  ) {
    return
  }
  // The cards already in the lane, without the one in the air: the position is in *that*
  // list, because that is the list the card lands in.
  const rest = state.placements.filter((p) => p.laneId === laneId && p.id !== moving.id)
  const ordered = placementsInOrder(rest, laneId)
  const at = Math.max(0, Math.min(atOf(ordered), ordered.length))
  ordered.splice(at, 0, moving)
  const rankById = new Map(ordered.map((p, i) => [p.id, i]))
  const stage = effectiveStage(state.lanes, laneId)
  const now = Date.now()
  const activity = record
    ? mergeBoardActivity(state.boardActivity ?? [], activityEvent(moving.boardId, 'card.updated', moving.itemId))
    : undefined
  set({
    placements: state.placements.map((p) => {
      if (p.id === moving.id) {
        // Arriving is entering a lane. A drop within the same lane is a position, not an arrival,
        // so its age keeps running — the warning it earned does not disappear because it moved a
        // few pixels.
        return { ...p, laneId, ...(p.laneId === laneId ? {} : { laneEnteredAt: now }), rank: rankById.get(p.id) ?? 0 }
      }
      return rankById.has(p.id) ? { ...p, rank: rankById.get(p.id)! } : p
    }),
    // The Done stamp belongs to leaf work only: an initiative's completion is derived from the
    // work beneath it, so landing one in a Done cell must never write resolvedAt onto it.
    items:
      stampDone || record
        ? state.items.map((i) => {
            if (i.id !== moving.itemId) return i
            if (!stampDone && !record) return i
            let next = i
            if (stampDone) {
              if (stage === 'done' && !i.resolvedAt) next = { ...next, resolvedAt: now }
              if (stage !== 'done' && i.resolvedAt) next = { ...next, resolvedAt: null }
            }
            return record ? { ...next, updatedAt: now } : next
          })
        : state.items,
    ...(activity ? { boardActivity: activity.next } : {}),
  })
  if (activity) void postBoardActivity(activity.written)
}

/**
 * Move a placement into a lane: stamp when it arrived — the clock card age reads — and rank
 * it last, because arriving in a lane means arriving at the bottom of it.
 */
export const toLane = (placements: Placement[], p: Placement, laneId: string): Placement => ({
  ...p,
  laneId,
  laneEnteredAt: Date.now(),
  rank: nextRank(placements, laneId),
})

/**
 * The one write path for an item's own content.
 *
 * Every content change — a field, a tag, a parent, a log entry — goes through here, so a change
 * has one shape: the items whose objects changed get a new revision, and nothing else moves. A
 * lock and a sync will both want to stand here later, and neither should have to find twenty call
 * sites to do it.
 *
 * Placements are deliberately not routed here. A move writes the item's log and its Done stamp,
 * but it is arrangement rather than content: a revision that changed every time a card was
 * dragged would tell a lock nothing useful, and would make a card someone is editing impossible
 * to rearrange.
 */
export function writeItems(
  state: Pick<Store, 'items' | 'placements' | 'boards'>,
  change: (item: Item) => Item,
  /**
   * The parent each changed item ends up with, when the change was a hierarchy edit. A parent is
   * an edge beside the item, so the write that carries it must say so or the server never hears
   * about it — a card would roll up in this tab and lose its parent on the next reload.
   */
  parents?: ReadonlyMap<string, string | null>,
): Item[] {
  const base = state.items
  // A card on an archived board is read-only: every content change goes through here, so the
  // board lock is enforced at this one seam as well as at the controls the reader sees.
  const next = base.map((item) =>
    itemOnArchivedBoard(state.boards, state.placements, item.id) ? item : change(item),
  )
  const sent: Array<{ item: Item; baseRev: number }> = []
  const at = Date.now()

  // A map hands back the same object for everything it left alone, so "what changed" is a
  // reference comparison — exact, and cheap.
  const result = next.map((item, index) => {
    if (item === base[index]) return item
    const updated = { ...item, rev: (base[index].rev ?? 0) + 1, updatedAt: at }
    sent.push({
      item: updated,
      baseRev: base[index].rev ?? 0,
      ...(parents?.has(item.id) ? { parentId: parents.get(item.id) ?? null } : {}),
    })
    return updated
  })

  // One **updated** row for each card the change touched, per board it is on. A note-only append is
  // conversation, not board activity, and is left to the card's Comments.
  for (const [index, after] of result.entries()) {
    const before = base[index]
    if (after === before || !changedForActivity(before, after)) continue
    for (const boardId of new Set(state.placements.filter((p) => p.itemId === after.id).map((p) => p.boardId))) {
      storeApi().getState().appendBoardActivity(activityEvent(boardId, 'card.updated', after.id))
    }
  }

  // Optimistic by construction: the change is in the store before anything is sent, so typing never
  // waits on a network. The answer arrives later, and it is the version that is kept.
  if (sent.length) enqueue(sent)
  return result
}

/** Whether a changed card is a board event, rather than a comment or a revision alone. */
export function changedForActivity(before: Item, after: Item): boolean {
  const { rev: _beforeRev, log: beforeLog, ...beforeRest } = before
  const { rev: _afterRev, log: afterLog, ...afterRest } = after
  if (JSON.stringify(beforeRest) !== JSON.stringify(afterRest)) return true
  const seen = new Set((beforeLog ?? []).map((entry) => entry.id))
  return (afterLog ?? []).some((entry) => !seen.has(entry.id) && entry.kind !== 'noted')
}

/** A local event before it is sent: the actor is this browser's person, when it has one. */
export function activityEvent(
  boardId: string,
  kind: BoardActivityEvent['kind'],
  itemId?: string,
  summary?: string,
): BoardActivityEvent {
  return {
    id: uid(),
    boardId,
    at: Date.now(),
    ...(currentAuthor() ? { actorId: currentAuthor() } : {}),
    kind,
    ...(itemId ? { itemId } : {}),
    ...(summary ? { summary } : {}),
  }
}

/** A design change, as one board-level summary. */
export function recordBoardChange(boardId: string, summary: string): void {
  storeApi().getState().appendBoardActivity(activityEvent(boardId, 'board.updated', undefined, summary))
}

/**
 * The board a workspace-level vocabulary change belongs to: the one on screen, when a board is.
 * A type is the workspace's, but a change made from a board's settings happened on that board;
 * the same change made in the template editor belongs to no board's stream.
 */
export function boardOnScreen(): string | undefined {
  const state = storeApi().getState()
  return isBoardSurface(state) ? state.boardId : undefined
}

/** A deletion leaves only an anonymous event, one per board the card was on. */
export function recordDeletedItems(state: Pick<Store, 'placements'>, ids: Set<string>): void {
  for (const itemId of ids) {
    const boards = new Set(state.placements.filter((p) => p.itemId === itemId).map((p) => p.boardId))
    if (boards.size === 0) continue
    storeApi().getState().redactBoardActivity(itemId)
    for (const boardId of boards) {
      storeApi().getState().appendBoardActivity(activityEvent(boardId, 'card.deleted'), itemId)
    }
  }
}

/**
 * The entries an operation just added to one card's log.
 *
 * A move records itself locally and is sent on its own, without a revision (see `appendHistory`).
 * Comparing the log lengths is enough because history is append-only: nothing before the old end
 * can have moved.
 */
export function addedLog(before: Pick<Store, 'items'>, after: Pick<Store, 'items'>, itemId: string): ItemLogEntry[] {
  const was = before.items.find((item) => item.id === itemId)?.log?.length ?? 0
  return (after.items.find((item) => item.id === itemId)?.log ?? []).slice(was)
}

/**
 * A new item, on its way to the server as well as into the store.
 *
 * Making a card is a write like any other, and the server hears about one the same way whether a
 * card was typed into or created: with the item and the revision behind it — which, for a card
 * nobody has seen before, is the first one. Without this a card made on an instance lived only in
 * the browser that made it, while the board it sat on went to the server.
 */
export function createdItem(item: Item, parentId?: string | null): Item {
  const first: Item = { ...item, rev: 1, updatedAt: item.updatedAt ?? item.createdAt }
  enqueue([{ item: first, baseRev: 0, ...(parentId !== undefined ? { parentId } : {}) }])
  return first
}

/**
 * The creator, at the moment an item is made.
 *
 * The same source the log's `by` comes from — this browser's person — and absent when nobody has said
 * who they are, which is the honest answer for a workspace that predates the record. A field of its
 * own rather than only the log entry, because the creator is a fact about the item that the API, an
 * agent and the panel all read without walking a history.
 */
export const creator = (): { createdById?: string } => (currentAuthor() ? { createdById: currentAuthor() } : {})

export const logEntry = (kind: ItemLogEntry['kind'], note?: string, mentions?: string[]): ItemLogEntry => ({
  id: uid(),
  at: Date.now(),
  kind,
  ...(note ? { note } : {}),
  ...(mentions?.length ? { mentions: [...new Set(mentions)] } : {}),
  ...(currentAuthor() ? { by: currentAuthor() } : {}),
})

/**
 * The history entry a move leaves, with this store's clock and author.
 *
 * The shape is the domain's (`movedEntry`): a lane edit rehomes cards too, and it must say so in the
 * same words a drag does — otherwise the same event would read two ways depending on which code
 * noticed it.
 */
export const moved = (lanes: Lane[], boardId: string, from: string | undefined, to: string, why?: string) =>
  movedEntry(lanes, boardId, from, to, { id: uid, at: Date.now(), by: currentAuthor(), why })

/**
 * The field edits worth keeping in a history: the decisions — a retype, a
 * reprioritisation, a re-date, a reassignment. Free text is not here, because it arrives one
 * keystroke at a time (see `logTextEdit`), and neither are `blocked`/`resolvedAt`, which have
 * their own events and their own clocks.
 */
export const FIELD_LOG: { key: keyof Item; label: string }[] = [
  { key: 'typeId', label: 'type' },
  { key: 'priority', label: 'priority' },
  { key: 'targetStartDate', label: 'target start' },
  { key: 'targetEndDate', label: 'target end' },
  { key: 'dueDate', label: 'due date' },
  { key: 'assignees', label: 'assignees' },
]

export const clip = (text: string) => (text.length > 48 ? `${text.slice(0, 47)}…` : text)

/** The entries for the fields this patch actually changed, in the order they are listed above. */
export function fieldEditEntries(before: Item, after: Item, state: Store): ItemLogEntry[] {
  const entries: ItemLogEntry[] = []
  for (const { key, label } of FIELD_LOG) {
    const from = before[key]
    const to = after[key]
    if (JSON.stringify(from) === JSON.stringify(to)) continue
    const name = (value: unknown): string => {
      // People read as people, or as nobody — the empty list and the missing field are the
      // same state and must not read as two.
      if (key === 'assignees') {
        const ids = (value as string[] | undefined) ?? []
        return ids.map((id) => state.users.find((u) => u.id === id)?.name ?? id).join(', ') || 'nobody'
      }
      if (value === undefined || value === null || value === '') return 'none'
      if (key === 'typeId') return state.issueTypes.find((t) => t.id === value)?.name ?? String(value)
      return String(value)
    }
    const entry = logEntry('edited', `${label}: ${name(from)} → ${name(to)}`)
    // The people behind an assignment edit: the demo's inbox addresses a notice to each of them,
    // the way an instance's targeted outbox event does. A history read on the server leaves the
    // fields off; the server already knows the change from the item before and after.
    if (key === 'assignees') {
      const beforeIds = ((from as string[] | undefined) ?? [])
      const afterIds = ((to as string[] | undefined) ?? [])
      const added = afterIds.filter((id) => !beforeIds.includes(id))
      const removed = beforeIds.filter((id) => !afterIds.includes(id))
      if (added.length) entry.assigneesAdded = added
      if (removed.length) entry.assigneesRemoved = removed
    }
    entries.push(entry)
  }
  return entries
}

/** The history entries for a description edit: one entry, plus the teammates newly tagged in it. */
export function descriptionEditEntry(before: string, after: string, note: string): ItemLogEntry {
  const already = new Set(referencedUserIds(before))
  const mentioned = referencedUserIds(after).filter((id) => !already.has(id))
  const entry = logEntry('edited', note)
  if (mentioned.length) entry.mentionsAdded = mentioned
  return entry
}

/**
 * Expand item ids to the union of their subtrees, cascading only from *roots* (ids
 * whose ancestor is not also in the set) so a cascade never double-processes work.
 */
export function subtreeRoots(ids: string[], graph: Pick<FlowState, 'items' | 'edges' | 'links' | 'placements' | 'lanes'>): Set<string> {
  const have = new Set(ids)
  const roots = ids.filter((id) => {
    let cur = decompositionParent(id, graph.edges)
    while (cur) {
      if (have.has(cur)) return false
      cur = decompositionParent(cur, graph.edges)
    }
    return true
  })
  const out = new Set<string>()
  for (const r of roots) {
    out.add(r)
    for (const d of descendants(r, graph)) out.add(d)
  }
  return out
}

/**
 * File items away.
 *
 * Completion and the flow decide the word: finished work is *archived*; unfinished discovery work
 * is *discarded*; unfinished delivery work is *cancelled*. All leave the boards in the same write
 * and come back the same way — the difference is what the work was, not what the person was allowed
 * to do with it.
 *
 * The verdict is taken once, from the workspace as it stands, and then kept on the item: rearranging
 * what is left of a board must not rewrite what happened to work that has already left it.
 */
export function fileAway(state: Store, ids: Set<string>, at: number, note?: string, roots: Set<string> = ids): Item[] {
  return writeItems(state, (item) => {
    if (!ids.has(item.id) || item.archived) return item
    // A discovery option is pre-commitment work: leaving the board is always a discard, never a
    // completed archive, whatever its rollup or history happens to say.
    const inDiscovery = state.placements.some(
      (placement) => placement.itemId === item.id && isDiscoveryStage(effectiveStage(state.lanes, placement.laneId)),
    )
    const outcome = inDiscovery ? 'discarded' : isComplete(item.id, state) ? 'archived' : 'cancelled'
    return {
      ...item,
      archived: true,
      archivedAt: at,
      // A finished item keeps no flag: absence is the completed case, so the field only ever
      // marks the items that left unfinished.
      ...(outcome !== 'archived' ? { discarded: true } : {}),
      // The note belongs to the item the person filed. A cascade files the subtree with it, but
      // repeating the same sentence on every child would make the parent's reason look like each
      // child's own.
      log: [...(item.log ?? []), logEntry(outcome, roots.has(item.id) ? note : undefined)],
    }
  })
}

// Before the store exists: anything this build cannot read is moved aside, untouched, so the demo
// that boots in its place is never mistaken for the person's workspace.
