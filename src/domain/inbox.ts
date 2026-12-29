/**
 * The inbox: what happened to the work a person watches.
 *
 * A row is one event about one item, in words a reader can act on. It is built from the workspace's
 * own record rather than kept beside it — on an instance the outbox is the source, and in the demo
 * the items' histories are — so a row cannot say something the board disagrees with.
 *
 * The sentence is deliberately plain and short: "Maya moved Rebuild the signup form to Done". The
 * board and cell travel beside it as context, not as part of the sentence, because a reader who
 * clicked from the wrong board needs to know which one this was.
 */

import type { Board, Item, ItemLogEntry, Lane, Stage, User } from './types'
import type { WebhookEventType } from './webhooks'
import { referencedUserIds } from './references'

/** Why an outbox event names a person directly. */
export type InboxTargetKind = 'mentioned' | 'assigned' | 'removed'

/** The stages, in the words a board prints. */
const STAGE_NAMES: Record<Stage, string> = {
  backlog: 'Backlog',
  ideas: 'Ideas',
  explore: 'Explore',
  readyToCommit: 'Ready to commit',
  notStarted: 'Not started',
  committed: 'Committed',
  inProgress: 'In progress',
  done: 'Done',
}

/** A health level in a sentence. The badge says "At risk"; a row says what that means. */
const HEALTH_NAMES: Record<string, string> = {
  healthy: 'on track',
  watch: 'worth watching',
  atRisk: 'at risk',
}

export interface InboxRow {
  /** The event's id, which is its identity and the key a list renders by. */
  id: string
  type: WebhookEventType
  at: number
  /**
   * The outbox position of the event, on a row built from one. The panel does not read it; the
   * digest does, so a watch that started after an event does not quote that event back.
   */
  seq?: number
  /** Whether this row is at or before the person's cursor. */
  read: boolean
  actorId?: string
  /** The actor's name, resolved where the row was built. Absent when nobody was named. */
  actor?: string
  itemId: string
  itemTitle: string
  boardId?: string
  boardName?: string
  laneId?: string
  laneName?: string
  fromStage?: Stage
  toStage?: Stage
  /** Why a card is blocked. */
  reason?: string
  /** The field names an edit changed. */
  fields?: string[]
  /** An initiative's health before and after, when the reading moved. */
  health?: { before: string; after: string }
  /** A note's id, so a future surface can open the entry rather than only the card. */
  entryId?: string
  mentions?: string[]
  /**
   * Why this row is addressed to its reader directly rather than only shown because they watch
   * the item: a teammate tag, an assignment or a removal. The inbox still holds watched rows,
   * whose sentence is the neutral third-person one.
   */
  direct?: InboxTargetKind
  /**
   * A line the source itself wrote, for a demo row built from a history entry whose kind has no
   * event of its own (an edit's "title: … → …"). An instance leaves it out: the outbox carries
   * the field names instead.
   */
  detail?: string
}

/** Who did it, as a sentence starts. Nobody is "Somebody", never a blank. */
export function inboxActor(row: Pick<InboxRow, 'actor'>): string {
  return row.actor?.trim() || 'Somebody'
}

/**
 * What the row says.
 *
 * One sentence per event, built from what the event carries. A kind this build does not know is
 * still shown — "Something happened to X" — because dropping it would make the inbox quietly
 * incomplete, and inventing a specific verb would be worse.
 */
export function inboxSentence(row: InboxRow): string {
  const who = inboxActor(row)
  switch (row.type) {
    case 'item.created':
      if (row.direct === 'assigned') return `${who} assigned you to ${row.itemTitle}`
      return `${who} created ${row.itemTitle}`
    case 'item.moved': {
      const to = row.laneName ?? (row.toStage ? STAGE_NAMES[row.toStage] : undefined) ?? 'another column'
      const from = row.fromStage && row.fromStage !== row.toStage ? ` from ${STAGE_NAMES[row.fromStage]}` : ''
      return `${who} moved ${row.itemTitle}${from} to ${to}`
    }
    case 'item.blocked':
      return `${who} blocked ${row.itemTitle}${row.reason ? ` — ${row.reason}` : ''}`
    case 'item.unblocked':
      return `${who} unblocked ${row.itemTitle}`
    case 'item.noted':
      if (row.direct === 'mentioned') return `${who} mentioned you in a comment on ${row.itemTitle}`
      return `${who} noted on ${row.itemTitle}`
    case 'item.mentioned': {
      if (row.direct === 'mentioned') return `${who} mentioned you in the description of ${row.itemTitle}`
      const count = row.mentions?.length ?? 0
      return `${who} mentioned ${count === 1 ? 'a teammate' : 'teammates'} in ${row.itemTitle}`
    }
    case 'item.updated': {
      if (row.direct === 'assigned') return `${who} assigned you to ${row.itemTitle}`
      if (row.direct === 'removed') return `${who} removed you from ${row.itemTitle}`
      const fields = row.fields?.length ? ` (${row.fields.join(', ')})` : row.detail ? ` (${row.detail})` : ''
      return `${who} edited ${row.itemTitle}${fields}`
    }
    case 'initiative.health_changed': {
      const after = row.health ? HEALTH_NAMES[row.health.after] ?? row.health.after : 'changed'
      const before = row.health ? HEALTH_NAMES[row.health.before] ?? row.health.before : undefined
      return `${row.itemTitle} is now ${after}${before ? ` (was ${before})` : ''}`
    }
    case 'objective.mapped':
      return `${who} mapped ${row.itemTitle} to an objective`
    case 'objective.unmapped':
      return `${who} unmapped ${row.itemTitle}`
    default:
      return `${who} changed ${row.itemTitle}`
  }
}

/** Where a row happened: the board, then the cell when the item is in one. */
export function inboxWhere(row: Pick<InboxRow, 'boardName' | 'laneName'>): string | undefined {
  if (row.boardName && row.laneName) return `${row.boardName} · ${row.laneName}`
  return row.boardName ?? row.laneName
}

/** Everything the demo's inbox needs to read a workspace, and nothing else. */
export interface DemoInboxInput {
  items: Item[]
  users: User[]
  boards: Board[]
  lanes: Lane[]
  watchedItemIds: string[]
  /**
   * When each watch began, by item id. The demo has no outbox positions, so a moment is its
   * equivalent: an entry older than the watch is history, not news.
   */
  watchStartedAt?: Record<string, number>
  /** Entries at or before this moment are read. The demo's cursor, held in this browser. */
  readAt: number
  /** The demo's person, who receives direct mention and assignment notices. */
  userId?: string
  /** A bound on how much history a bell should read; newest first after the sort. */
  limit?: number
}

/**
 * The inbox a browser can build with no server.
 *
 * On an instance the outbox is the record and the server answers this question. A static build has
 * no outbox, so it reads the one record it does have — the items' histories — for the items this
 * person watches. The row shapes are the same, which is what lets the panel and its tests be one.
 */
export function demoInboxRows(input: DemoInboxInput): InboxRow[] {
  const watched = new Set(input.watchedItemIds)
  const userId = input.userId
  const userById = new Map(input.users.map((user) => [user.id, user]))
  const boardById = new Map(input.boards.map((board) => [board.id, board]))
  const laneById = new Map(input.lanes.map((lane) => [lane.id, lane]))
  const rows = new Map<string, InboxRow>()
  const add = (row: InboxRow | undefined) => {
    if (row && !rows.has(row.id)) rows.set(row.id, row)
  }

  for (const item of input.items) {
    const entryAt = (entry: ItemLogEntry) => demoRowOf(item, entry, userById, boardById, laneById, input.readAt)
    const watchedItem = watched.has(item.id)
    const beganAt = input.watchStartedAt?.[item.id] ?? 0
    let taggedInHistory = false
    for (const entry of item.log ?? []) {
      // A person's own acts are not news to them, whether watched or named.
      if (userId && entry.by === userId) continue
      const direct = userId ? directTargetOf(entry, userId) : undefined
      const descriptionTag = direct?.kind === 'mentioned' && entry.kind === 'edited' && Boolean(entry.mentionsAdded?.length)
      const watchedNews = watchedItem && entry.at >= beganAt
      // An assignment or a comment mention is the watched event itself, addressed to the person
      // when it names them. A description tag is a second event beside the description edit.
      if (watchedNews || (direct && !descriptionTag)) {
        const row = entryAt(entry)
        if (row) add({ ...row, ...(direct ? { direct: direct.kind } : {}) })
      }
      if (descriptionTag) {
        taggedInHistory = true
        const row = demoRowOf(
          item,
          entry,
          userById,
          boardById,
          laneById,
          input.readAt,
          'item.mentioned',
          'mentioned',
        )
        if (row) add({ ...row, id: `${entry.id}:mentioned`, mentions: entry.mentionsAdded })
      }
    }

    // A card imported or seeded with a tag has no edit event carrying the new ids; its current
    // description is still the record a demo can read. A real edit history already named them.
    if (userId && !taggedInHistory && referencedUserIds(item.description ?? '').includes(userId)) {
      const edited = [...(item.log ?? [])].reverse().find((entry) => entry.kind === 'edited' && entry.note === 'description edited')
      const creator = [...(item.log ?? [])].reverse().find((entry) => entry.kind === 'created')
      const by = edited?.by ?? creator?.by
      if (userId && by === userId) continue
      const entry: ItemLogEntry = {
        id: `${item.id}:description-mention`,
        at: edited?.at ?? item.createdAt,
        kind: 'edited',
        ...(by ? { by } : {}),
      }
      const row = demoRowOf(
        item,
        entry,
        userById,
        boardById,
        laneById,
        input.readAt,
        'item.mentioned',
        'mentioned',
      )
      add(row ? { ...row, mentions: [userId] } : undefined)
    }
  }

  const sorted = [...rows.values()]
  sorted.sort((left, right) => right.at - left.at || right.id.localeCompare(left.id))
  return typeof input.limit === 'number' ? sorted.slice(0, input.limit) : sorted
}

/** Why this history entry names a person directly, when it does. */
function directTargetOf(
  entry: ItemLogEntry,
  userId: string,
): { kind: InboxTargetKind; descriptionTag?: boolean } | undefined {
  if (entry.kind === 'noted' && entry.mentions?.includes(userId)) return { kind: 'mentioned' }
  if (entry.assigneesAdded?.includes(userId)) return { kind: 'assigned' }
  if (entry.assigneesRemoved?.includes(userId)) return { kind: 'removed' }
  if (entry.kind === 'edited' && entry.mentionsAdded?.includes(userId)) {
    return { kind: 'mentioned', descriptionTag: true }
  }
  return undefined
}

function demoRowOf(
  item: Item,
  entry: ItemLogEntry,
  userById: Map<string, User>,
  boardById: Map<string, Board>,
  laneById: Map<string, Lane>,
  readAt: number,
  typeOverride?: WebhookEventType,
  direct?: InboxTargetKind,
): InboxRow | undefined {
  const type = typeOverride ?? demoTypeOf(entry.kind)
  if (!type) return undefined
  const board = entry.boardId ? boardById.get(entry.boardId) : undefined
  const lane = entry.toLaneId ? laneById.get(entry.toLaneId) : undefined
  return {
    id: entry.id,
    type,
    at: entry.at,
    read: entry.at <= readAt,
    ...(entry.by ? { actorId: entry.by } : {}),
    ...(entry.by ? { actor: userById.get(entry.by)?.name ?? 'Somebody' } : {}),
    itemId: item.id,
    itemTitle: item.title,
    ...(board ? { boardId: board.id, boardName: board.name } : {}),
    ...(lane ? { laneId: lane.id, laneName: lane.name } : {}),
    ...(entry.fromStage ? { fromStage: entry.fromStage } : {}),
    ...(entry.toStage ? { toStage: entry.toStage } : {}),
    ...(entry.kind === 'blocked' && entry.note ? { reason: entry.note } : {}),
    ...(entry.kind === 'noted' ? { entryId: entry.id } : {}),
    ...(entry.mentions?.length ? { mentions: entry.mentions } : {}),
    ...(entry.kind === 'edited' && entry.note ? { detail: entry.note } : {}),
    ...(direct ? { direct } : {}),
  }
}

/** The history kinds that belong in an inbox — a checklist tick is not news about the work. */
function demoTypeOf(kind: string): WebhookEventType | undefined {
  switch (kind) {
    case 'created':
      return 'item.created'
    case 'moved':
      return 'item.moved'
    case 'blocked':
      return 'item.blocked'
    case 'unblocked':
      return 'item.unblocked'
    case 'noted':
      return 'item.noted'
    case 'edited':
    case 'archived':
    case 'discarded':
    case 'cancelled':
    case 'restored':
      return 'item.updated'
    default:
      return undefined
  }
}
