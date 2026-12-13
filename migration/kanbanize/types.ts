/**
 * The shapes `readExport` returns. Everything here is camelCase and already unified, so the later
 * steps (mapping, writing the workspace, the report) never look at the raw file layout:
 *
 * - one list of cards for live, archived and discarded cards, each with `state`, `columnId`, `laneId`;
 * - structure maps (`workflows`, `lanes`, `columns`, ...) are lists that carry their own id;
 * - comments are kept per card id, taken from the comment file, else from `last_comment`, else empty.
 *
 * The raw files use `0` for "no parent" and `null` / missing for "not set"; both become `null` here.
 * Times are the ISO strings of the export (UTC), dates are `YYYY-MM-DD`, nothing is parsed.
 */

export type KzCardState = 'live' | 'archived' | 'discarded'

export interface KzBoard {
  id: number
  workspaceId: number
  name: string
  description: string
  isArchived: boolean
}

/** Workflow type of the export: 0 = cards, 1 = initiatives, 2 = timeline. */
export type KzWorkflowType = 0 | 1 | 2

export interface KzWorkflow {
  id: number
  type: KzWorkflowType
  position: number
  isEnabled: boolean
  name: string
  description: string
  topLaneIds: number[]
  bottomLaneIds: number[]
  topColumnIds: number[]
  bottomColumnIds: number[]
  /** Ordered column ids per section (1 to 5), parents followed by their nested columns; `section_columns`. */
  sectionColumnIds: Record<number, number[]>
}

export interface KzLane {
  id: number
  workflowId: number
  /** `null` for a top-level lane. */
  parentLaneId: number | null
  name: string
  description: string
  color: string
}

export interface KzColumn {
  id: number
  workflowId: number
  /** 1 Backlog, 2 Requested, 3 In Progress, 4 Done, 5 Ready to Archive. */
  section: number
  /** `null` for a top-level column; a nested column names its parent. */
  parentColumnId: number | null
  name: string
  description: string
  color: string
  /** Card limit of the column, `null` when there is none (the raw `0`). */
  limit: number | null
  cardsPerRow: number
  /** 1 = working, 2 = waiting. */
  flowType: number
  checklistItemIds: number[]
}

/** An exit criterion of a column. */
export interface KzChecklistItem {
  id: number
  columnId: number
  text: string
  position: number
}

/** A limit on one cell: the column crossed with a lane. */
export interface KzCellLimit {
  columnId: number
  laneId: number
  limit: number
}

export interface KzMergedArea {
  id: number
  primaryColumnId: number
  limit: number | null
  laneIds: number[]
  columnIds: number[]
}

/**
 * Order is carried by the lists of the structure, not by the order of keys in its maps, and the
 * reader already applies it, so nobody downstream looks at raw JSON for it:
 * - `workflows` are in board order (`workflowOrder`), `lanes` and `columns` by workflow in that order,
 *   lanes within a workflow by its `topLaneIds`, columns by section and then by `sectionColumnIds`;
 * - `topLaneIds`, `topColumnIds`, `bottomColumnIds`, `sectionColumnIds` and `childColumnIds` are the
 *   export's ordered lists, unchanged.
 * Whatever a list does not name comes last, by id.
 */
export interface KzStructure {
  boardId: number
  name: string
  description: string
  isArchived: boolean
  /** Workflow ids in board order. */
  workflowOrder: number[]
  workflows: KzWorkflow[]
  lanes: KzLane[]
  columns: KzColumn[]
  checklistItems: KzChecklistItem[]
  /** Ordered child column ids per parent column id; `child_columns`. */
  childColumnIds: Record<number, number[]>
  cellLimits: KzCellLimit[]
  /** How many entries `lane_section_limits` has. They are counted, never carried, so the shape is not read. */
  laneSectionLimitCount: number
  mergedAreas: KzMergedArea[]
  /** `allow_exceeding`: whether a column limit may be exceeded on this board. */
  allowExceeding: boolean
}

export interface KzUser {
  id: number
  username: string
  realName: string
  avatar: string | null
}

export interface KzCardType {
  id: number
  name: string
  description: string
  color: string
  isEnabled: boolean
}

export interface KzTag {
  id: number
  label: string
  color: string
  isEnabled: boolean
}

export interface KzSubtask {
  id: number
  description: string
  ownerUserId: number | null
  finishedAt: string | null
  /** `YYYY-MM-DD` or an ISO time, as the export has it. */
  deadline: string | null
  createdAt: string
  position: number
}

/** `type` is the raw `link_type`: child, parent, relative, predecessor or successor. */
export type KzLinkType = 'child' | 'parent' | 'relative' | 'predecessor' | 'successor'

/**
 * A link as seen from the card that holds it. `type` is the role of the linked card relative to this
 * card: `{ cardId: 105, type: 'predecessor' }` on card 104 means 105 is the predecessor of 104. Among
 * live cards a link is written on both cards with the inverse type (child and parent, predecessor
 * and successor, relative and relative). Archived and discarded cards carry no links, so a link to
 * one exists on the live side only. `cardId` may also be outside the export.
 */
export interface KzLink {
  cardId: number
  type: KzLinkType
}

export interface KzSticker {
  id: number
  stickerId: number
}

/** A ticked exit criterion of the column the card sits in (or sat in). */
export interface KzCheckedCriterion {
  itemId: number
  comment: string
  checkedAt: string
}

/** The card's own list of attachments; the files are described by the manifest. */
export interface KzCardAttachment {
  id: number
  fileName: string
  link: string
}

export interface KzCardTimes {
  createdAt: string
  lastModified: string
  inCurrentPositionSince: string
  firstRequestTime: string | null
  firstStartTime: string | null
  firstEndTime: string | null
  lastRequestTime: string | null
  lastStartTime: string | null
  lastEndTime: string | null
}

export interface KzCard {
  id: number
  customId: string | null
  boardId: number
  workflowId: number
  title: string
  /** HTML, as Kanbanize stores it; may be empty. */
  description: string
  state: KzCardState
  /** The column of a live card, `last_column_id` for an archived or discarded one. May no longer exist. */
  columnId: number
  /** The lane of a live card, `last_lane_id` for an archived or discarded one. May no longer exist. */
  laneId: number
  /** Section of the column, only for live cards. */
  section: number | null
  /** Position in the cell, only for live cards. */
  position: number | null
  ownerUserId: number | null
  /** Only the single card files list co-owners. */
  coOwnerIds: number[]
  reporterUserId: number | null
  typeId: number | null
  /** Hex colour without `#`; `34a97b` is the default. */
  color: string
  /** 1 to 4; 3 is the default. `null` only when neither file gives one. */
  priority: number | null
  deadline: string | null
  isBlocked: boolean
  /** The comment on the block, `null` when the card is not blocked or the block has none. */
  blockComment: string | null
  tagIds: number[]
  stickers: KzSticker[]
  subtasks: KzSubtask[]
  linkedCards: KzLink[]
  checkedCriteria: KzCheckedCriterion[]
  attachments: KzCardAttachment[]
  /** From the initiative details, `YYYY-MM-DD`. */
  plannedStartDate: string | null
  plannedEndDate: string | null
  times: KzCardTimes
  archivedAt: string | null
  discardedAt: string | null
  discardComment: string | null
  /** The card's revision counter (`revision`), `null` when the export has none. */
  revision: number | null
  /** How many comments Kanbanize says the card has (`comment_count`); the comment list may hold fewer. */
  commentCount: number
}

export interface KzComment {
  id: number
  type: string
  /** HTML or text as the export has it. */
  text: string
  authorUserId: number | null
  createdAt: string
  lastModified: string
}

/** One line of `anhaenge/manifest.json`. */
export interface KzManifestEntry {
  cardId: number
  attachmentId: number
  source: string
  fileName: string
  /** Relative to `anhaenge/`; `null` when the file could not be fetched. */
  path: string | null
  bytes: number | null
  sha256: string | null
  contentType: string | null
  /** The reason a file is missing, else `null`. */
  error: string | null
}

export interface KzExport {
  boards: KzBoard[]
  /** Keyed by board id. */
  structures: Map<number, KzStructure>
  users: KzUser[]
  cardTypes: KzCardType[]
  tags: KzTag[]
  /** Live, archived and discarded cards in one list. */
  cards: KzCard[]
  /** Keyed by card id; every card has an entry, empty when there is no comment. */
  comments: Map<number, KzComment[]>
  attachments: KzManifestEntry[]
}
