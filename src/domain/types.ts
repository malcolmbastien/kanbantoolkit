// Kanban Toolkit domain model (v2).
//
// Generic parent/child hierarchy + user-defined issue types + LeanKit-style lane
// boards. A card's board and cell are explicit Placement records; there is no
// level or resolution field anywhere.

/**
 * A user-defined issue type. A label, a colour and optionally an icon — columns come from the
 * board, and none of the three changes anything derived.
 */
export interface IssueType {
  id: string
  name: string
  color: string
  /** A key into the curated icon set (`typeIcons.ts`), drawn beside the name. Absent: no icon. */
  icon?: string
}

/**
 * A board's own label for an initiative: a name, a colour and an optional icon. It says what
 * category an initiative belongs to — a bet, a programme, an experiment — and every category
 * behaves identically: no lifecycle, no columns, no WIP, and no effect on rollup, health,
 * dependencies or metrics.
 */
export interface InitiativeCategory {
  id: string
  name: string
  color: string
  /** Optional key into the curated icon set; drawn in the category's colour beside its name. */
  icon?: string
}

/** A board's own tag: a name, a colour and optionally an icon, and nothing else. A tag says
 * what work is *about* — an item carries several, added freely. It is a label: no lifecycle, no
 * columns, no WIP, nothing derived from it. Filters and the vocabulary UI read it. */
export interface Tag {
  id: string
  name: string
  color: string
  /** A key into the curated icon set (`typeIcons.ts`), drawn beside the name. Absent: no icon. */
  icon?: string
}

/**
 * A person. Items reference users by id; surfaces show the full name (dropdowns)
 * or the initials / photo (cards).
 */
export interface User {
  id: string
  /** Full name, e.g. 'Riley Kim'. */
  name: string
  /** Optional profile photo (data URL or path). Falls back to initials. */
  avatarUrl?: string
}

export type SplitOrientation = 'columns' | 'rows'

/**
 * A stage type for a top-level column.
 *
 * A discovery flow carries Ideas, Explore and Ready to commit — uncommitted
 * options. A delivery flow carries Committed, In progress and Done — committed
 * work. A leaf's status is the stage of the top-level column it sits under,
 * which lets status roll up the hierarchy. Users split these columns to build
 * finer team workflows; sub-lanes inherit the stage.
 */
export type DiscoveryStage = 'ideas' | 'explore' | 'readyToCommit'
export type DeliveryStage = 'committed' | 'inProgress' | 'done'
/**
 * Stage tokens written by workspaces before the discovery flow existed. They
 * remain readable through migration and old move logs so existing data can be
 * repaired without losing history.
 */
export type LegacyStage = 'backlog' | 'notStarted'
export type Stage = DiscoveryStage | DeliveryStage | LegacyStage

/**
 * What a lane is for, in flow terms: work **waits** there (`queue` — Ready, review, approval)
 * or is **done** there (`active`). Not the lane's flow kind (cards/initiatives, read from the
 * flow) and not a lifecycle: a mark the team sets once per column, which the flow readings
 * count time against. Absent reads as Active — the default needs no storing.
 */
export type LaneKind = 'queue' | 'active'

/** One condition a card meets before it leaves a cell. The text is at most 2,000 characters. */
export interface ExitCriterion {
  id: string
  text: string
}

/** A tick on one criterion: when, by whom and an optional note. It belongs to the card. */
export interface CriterionCheck {
  criterionId: string
  at: number
  by?: string
  note?: string
}

/**
 * A LeanKit lane. A lane with no children is a leaf **cell** that holds cards.
 * A lane with children is a **container**; `orientation` says how its children
 * are arranged ('columns' = side by side, 'rows' = stacked). Any leaf can be
 * split into a container of either orientation, recursively — so the grid is
 * non-uniform, exactly like LeanKit.
 */
export interface Lane {
  id: string
  boardId: string
  parentId: string | null
  order: number
  name: string
  /**
   * The lane tree this lane belongs to: a board's flow, by id.
   *
   * A board carries **one initiatives flow** — the external representation management reads,
   * with typed sections and the cells initiatives are arranged in — and **one or more cards
   * flows**, the team's own column sets, each with its own name, splits and WIP limits. They
   * share a shape, not a fate: renaming or splitting one never touches another, which is what
   * lets a team rework its board without changing what the organisation sees.
   *
   * A subtree never mixes flows, so any walk from a lane stays inside its own tree. The flow's
   * kind is read from the flow (`kindOf`); the lane's own queue/active mark is `kind`, below.
   */
  flowId: string
  /** Present on containers: how children are arranged. */
  orientation?: SplitOrientation
  /** Stage type (top-level columns); inherited by descendants. */
  stage?: Stage
  /** Optional WIP limit (counts placements anywhere in the lane's subtree). */
  wipLimit?: number
  /**
   * Optional policy text — the lane's rules of play (entry/exit criteria, etc.).
   * Shown on the lane header via an info icon when present.
   */
  description?: string
  /**
   * Queue or Active (see `LaneKind`). Cards-flow lanes only; absent takes the stage default —
   * Queue in Backlog and Not Started, Active in In Progress and Done — unless an ancestor is
   * marked. Inherited by splits and additions; a move records the kind it landed in, so
   * re-marking a lane never rewrites the history the flow readings are computed from.
   */
  kind?: LaneKind
  /**
   * What a card meets before moving forward out of this cell: at most 50, and enforced by
   * `moveCard`. Child lanes inherit every ancestor's criteria dynamically.
   */
  exitCriteria?: ExitCriterion[]
}

/**
 * The lens a board presents, named by its type. Depth is structural (a board
 * can aggregate boards at any depth); the band picks the view:
 * - `team`      — L1 operational: renders work (lanes, cards, WIP).
 * - `program`   — L2 coordination: aggregates linked workflows and shows the interfaces.
 * - `portfolio` — L3 strategic: objectives and the initiatives mapped to them.
 */
export type BoardBand = 'team' | 'program' | 'portfolio'

/** One workflow a program board aggregates: a source board and one of its flows. */
export interface BoardWorkflowLink {
  boardId: string
  flowId: string
}

/** A workspace-level org category for boards. General is built in; missing or stale ids resolve to it. */
export interface BoardCategory {
  id: string
  name: string
}

/** A workspace-level context label a board can carry, with its own vocabulary colour. */
export interface BoardLabel {
  id: string
  name: string
  color: string
}

/** A board: a container that owns a lane grid and/or aggregates other boards. */
export interface Board {
  id: string
  name: string
  band: BoardBand
  /** The workspace category this board belongs to; absent or stale reads as General. */
  boardCategoryId?: string
  /** Cross-team context labels this board carries; ids are pruned to live workspace labels. */
  labelIds?: string[]
  /**
   * The categories this board's initiatives can be: its own vocabulary for the outcomes it owns.
   *
   * Deliberately per board, unlike `IssueType`, which is workspace-wide — a card type is the
   * *work* vocabulary everyone doing that work shares, while an initiative category is what a
   * board says about its own outcomes, and a portfolio board's "Bet" means nothing on a team
   * board.
   *
   * Absent or empty means None only. **None is the absence of a value, not an entry in this
   * list**: `Item.initiativeCategoryId === undefined` *is* None, so there is no row anyone can
   * delete and old state reads as None with no backfill.
   */
  initiativeCategories?: InitiativeCategory[]
  /**
   * The tags this board's work can carry: its own vocabulary, for the same reason — a team
   * board's "tech-debt" means nothing on a portfolio board. Absent or empty
   * means no tags at all, which is the empty state rather than an option: a set of tags is a set,
   * so there is no "None" entry here to protect.
   */
  tags?: Tag[]
  /**
   * The board's own voice: what it is and how to read it, in the team's words. The board
   * board settings edits it in place, and the command palette searches it.
   */
  description: string
  /**
   * Retired: hidden from the board picker, the board workspace's live list and the aggregation
   * bands, and fully read-only — its properties, settings, lanes, items and placements cannot be
   * changed. It lives in its category's archived view, where it can be unarchived. Aggregation
   * edges are deliberately kept, so unarchiving restores the graph exactly. `archiveBoard` /
   * `unarchiveBoard`.
   */
  archived?: boolean
  /** When it was retired. */
  archivedAt?: number
  /**
   * Workflows a program board aggregates. Each link names a source board and one of its flows — a
   * team's initiatives or cards flow, or another program's initiatives flow. A team or portfolio
   * board links no workflows; a portfolio reads only the initiatives mapped to its objectives.
   */
  linkedWorkflows?: BoardWorkflowLink[]
  /**
   * Type a new card gets on this board (never the reserved Initiative type). Every card type
   * is available on every board: a type is a workspace-wide label, so a board either has it —
   * which is to say everyone does — or the type does not exist.
   */
  defaultCardTypeId?: string
  /**
   * The cell a new card lands in — and where a card moved onto this board will land.
   *
   * A board's first leaf is a reasonable guess and a poor answer: it is a cell a team would
   * never choose, and it changes the moment they split the column before it. Absent means the
   * first leaf, so a board that has never said still behaves as it did.
   */
  defaultDropLaneId?: string
  /**
   * How per-lane WIP limits are enforced on this board:
   * `visualize` (default) — tint at/over the limit, moves always allowed;
   * `justify` — allow exceeding a limit, but ask for a reason (recorded as a comment);
   * `block` — reject a move that would push a lane (or a limited ancestor) over its limit.
   */
  wipEnforcement?: 'visualize' | 'justify' | 'block'
}

/**
 * What a flow *is*, rather than which flow it is.
 *
 * - `cards`       — the team's own flow. Cards live in its leaves. A board may carry several.
 * - `initiatives` — the external representation: typed sections, and the cells initiatives
 *                   are arranged in. A board has exactly one, and it is not the team's to
 *                   reshape away: it starts as the standard four sections.
 *
 * The kind is a property of the flow, never of a lane — that is what lets two cards flows
 * exist on one board without either answering for the other.
 */
export type FlowKind = 'cards' | 'initiatives' | 'discovery'

/**
 * One lane tree on a board.
 *
 * The old model had two trees per board, told apart by a string on every lane. Naming the tree
 * instead is what lets a board carry more than one cards flow: a lane points at its flow, the
 * flow says what kind of tree it is and what the board calls it, and `order` puts the board's
 * cards flows in the order the tab strip shows them. The initiatives flow is always one, and
 * its order is not the team's business.
 */
export interface BoardFlow {
  id: string
  boardId: string
  kind: FlowKind
  /** What the board calls it: "Delivery", "Support", "Cards". */
  name: string
  /**
   * What this workflow is for, in the board's own words — optional. It is the line under the
   * workflow's name; a workflow with no line shows only its name and count.
   */
  description?: string
  /**
   * The workflow's own colour and optional icon, replacing the coloured dot with a mark the team
   * picks. Absent keeps the board's default colour for its kind. A value names a preset hex or
   * one glyph from the curated set; unknown values are ignored.
   */
  color?: string
  icon?: string
  /** Position among the board's flows of the same kind; 0 for the first. */
  order: number
}

/**
 * One lane tree a template describes.
 *
 * A template is a set of **cards flows** — a team's design — and never the initiatives flow: the
 * shape the organisation reads is the standard one, not something a team's template can change.
 * `key` is the flow's identity inside the template; the lane's `flowKey` points at it.
 */
export interface TemplateFlow {
  key: string
  kind: FlowKind
  name: string
  color?: string
  icon?: string
  order: number
}

/**
 * A lane inside a template. `key` wires parents to children *within the template*; real
 * lane ids are minted on instantiation, so a template can be used any number of times.
 *
 * Templates describe **cards flows** — a team's design. The initiatives flow a board starts
 * with is the standard one, not the template's.
 */
export interface TemplateLane {
  key: string
  /** The template flow this lane belongs to, by key. */
  flowKey: string
  /** `null` means "a child of the flow's root" — the root itself is structural, not stored. */
  parentKey: string | null
  order: number
  name: string
  orientation?: SplitOrientation
  stage?: Stage
  wipLimit?: number
  description?: string
  /** Queue or Active, as on a board lane; unmarked follows the stage default. A board made from this template carries it onto its lanes. */
  kind?: LaneKind
}

/**
 * A board *design*, not its work: the lane tree, which card types it allows and how it
 * enforces WIP. It carries no items, placements or linked workflows — those are
 * org-specific, and a template is meant to be reused across the organisation.
 */
export interface BoardTemplate {
  id: string
  name: string
  band: BoardBand
  /** The design's flows, initiatives first: it is fixed at the top, above every cards flow. */
  flows: TemplateFlow[]
  lanes: TemplateLane[]
  /**
   * The initiative categories a board made from this design starts with — the same board-owned
   * vocabulary `Board.initiativeCategories` carries, kept with the design rather than shared with
   * another board.
   */
  initiativeCategories?: InitiativeCategory[]
  defaultCardTypeId?: string
  wipEnforcement?: 'visualize' | 'justify' | 'block'
}

/** A notable event in an item's history. Append-only. */
export type ItemLogKind =
  | 'created'
  | 'moved'
  | 'edited'
  | 'linked'
  | 'unlinked'
  | 'blocked'
  | 'unblocked'
  | 'archived'
  | 'discarded'
  | 'cancelled'
  | 'unarchived'
  | 'noted'
  | 'limit'

/**
 * A checklist entry inside a card — finer-grained work than a schedulable card.
 * It has no placement, never counts as WIP, and never affects rollup.
 */
export interface ChecklistEntry {
  id: string
  text: string
  done: boolean
  /** Who the point is for: a person's id from `users`. */
  assigneeId?: string
  /** The day the point is due, `YYYY-MM-DD`. */
  dueDate?: string
  /** When the point was ticked, in milliseconds. Set on ticking, cleared on unticking. */
  doneAt?: number
}

export interface ItemLogEntry {
  id: string
  at: number
  kind: ItemLogKind
  /**
   * Who made the change, as a user id — or absent when nobody was named. Optional because a
   * history written before identities existed has no author to claim, and inventing one would be
   * worse than the blank.
   */
  by?: string
  /**
   * The token a change was made with, when it was not made in the app: an agent's or a script's
   * name, written by the server and never by a client. Absent on anything a person did at the
   * board, so "Maya" and "Maya via CI bot" stay different sentences.
   */
  via?: string
  /** What happened, in the words of the moment — a move's lane names as they were then. */
  note?: string
  /**
   * The people a note mentions, as user ids. Part of the note, never a thread: there is no reply
   * and no parent. The typed `@Name` stays in `note`; this is the identity behind it, so a rename
   * does not turn a mention into somebody else and a removed account still has a name to fall back
   * to. Absent on every entry that is not a note, and on notes written before mentions existed.
   */
  mentions?: string[]
  /**
   * For an edited entry that changed assignment: the people newly on the card and the people
   * taken off it. The demo's inbox reads these to address a notice to that person, the same way
   * an instance addresses its outbox event through `inbox_targets`. Optional, so a history
   * written before these existed still reads.
   */
  assigneesAdded?: string[]
  assigneesRemoved?: string[]
  /** For an edited entry that changed a description: the teammates newly tagged in it. */
  mentionsAdded?: string[]
  /**
   * For a move: the cell it came from and the one it went to. Linkage, not display — the note
   * is what a person reads, and it stays true after a lane is renamed or removed, which is why
   * neither the note nor the panel ever looks a lane up. Optional, so an entry written before
   * these existed, or by an event that is not a move, carries neither.
   */
  fromLaneId?: string
  toLaneId?: string
  /**
   * The stage the move landed in, and — when it is known — the one it left. Stages rather than
   * lane ids alone, because the four stages are fixed while a team is free to rename, split and
   * rearrange its columns: a history written in stages cannot be corrupted by a later board
   * design, which is what the flow metrics are read from.
   */
  fromStage?: Stage
  toStage?: Stage
  /**
   * For a move: the lane kind it landed in (Queue/Active), stamped beside the stage for the
   * same reason — the kind is editable later, and a reading of the past must not change when
   * a lane is re-marked. Absent on moves recorded before lanes could be marked; those read
   * as Active, the default.
   */
  toLaneKind?: LaneKind
  /** The board the move happened on: a card can sit on more than one, and each board's flow
   * reads only its own moves. */
  boardId?: string
}

/**
 * A file on a card. The record is the workspace's; the bytes are kept by the server's storage and
 * reached through a short-lived address, never through this record. Not part of the workspace file:
 * a card carries no list of its files, and the server answers them on their own route.
 */
export interface Attachment {
  id: string
  itemId: string
  /** The name the file arrived with, as given. Kept here and nowhere else. */
  fileName: string
  contentType: string
  /** In bytes. */
  size: number
  /** Hex SHA-256 of the content, when it is known. */
  sha256?: string
  /** Epoch milliseconds. */
  createdAt: number
  createdById?: string
}

/** A card, without any board/state/level field. */
export interface Item {
  id: string
  title: string
  description?: string
  typeId: string
  /**
   * Who created it: a user id, written once when the item is made and never edited. Absent on work
   * that predates the record — a name invented for it would be a guess dressed as a fact.
   */
  createdById?: string
  /**
   * An initiative's category — a board's own label for it (see `InitiativeCategory`), never a
   * card's: `setInitiativeCategory` refuses one on a card. Absent means None. This is *not*
   * `typeId`, which is what makes an item an initiative in the first place.
   */
  initiativeCategoryId?: string
  /**
   * The tags this item carries (see `Tag`), on a card or an initiative alike. Ids, never copies:
   * a tag renamed renames everywhere at once. Absent or empty is no tags.
   */
  tagIds?: string[]
  /** Assignee user ids (see `User`). A card or initiative can have several. */
  assignees?: string[]
  /**
   * Priority — a judgement the team makes, so unlike level, dependency state and status
   * it is stored rather than derived. It never affects rollup, WIP or status.
   */
  priority?: 'urgent' | 'high' | 'medium' | 'low'
  /** Target start / end dates, ISO 'YYYY-MM-DD'. Shown on the management dashboard. */
  targetStartDate?: string
  targetEndDate?: string
  /**
   * When this piece of work is due: one ISO day, and a promise rather than a plan.
   *
   * The target window beside it is the span a management surface reads; this is the single date a
   * reader is held to, and the one "overdue" speaks about. They are deliberately separate fields —
   * a card can be planned across a quarter and promised for one day, and aliasing one for the other
   * would make both lie. Optional, and allowed on an initiative as on a card: the no-estimate rule
   * is about size, not deadlines. It never affects status, rollup, WIP or a dependency.
   */
  dueDate?: string
  /**
   * Where this work lives elsewhere: the label the team chose, and the address it points at.
   *
   * A reference, not a relationship. Nothing about it affects status, rollup, WIP or a dependency,
   * the app never fetches the address (no preview, no icon, no metadata), and the other system
   * cannot push anything back through it. The URL makes the link — an address a browser may follow
   * (`http`/`https` only) — and the label is what the card shows; without a label it reads as the
   * site's host.
   */
  externalLabel?: string
  externalUrl?: string
  createdAt: number
  /**
   * When the item was last changed — creation, an edit, a move, a note, a tick, a file or restore.
   * Optional so work written before this record reads without a migration; readers fall back to the
   * newest history stamp or the creation day. Epoch milliseconds.
   */
  updatedAt?: number
  /**
   * The item's revision: incremented once per accepted change to its own **content**. Optional,
   * so a workspace written before this existed reads without a migration — absent means "never
   * revised". A placement is arrangement, not content, and never moves it (see `store.ts`).
   */
  rev?: number
  resolvedAt?: number | null
  /** Reason captured when a soft WIP limit was crossed. */
  lastMoveReason?: string
  /**
   * A special status the user applies explicitly. It is independent of the board
   * cell and of any link — blocking an item never moves it and never counts as WIP.
   */
  blocked?: boolean
  /** Optional reason captured when the item was blocked. */
  blockedReason?: string
  /**
   * Filed away: archived items leave the boards (cards workflow, initiatives
   * workflow, boundary pins, lane counts) but stay in the data — they remain
   * searchable and still appear in linked-issue surfaces (hierarchy, links).
   * Archiving a parent cascades to its whole subtree.
   */
  archived?: boolean
  /** When the item was archived. */
  archivedAt?: number
  /**
   * Filed away unfinished.
   *
   * A completed item is *archived*; unfinished work leaves the boards as a **discarded** discovery
   * option or a **cancelled** delivery item. Both leave the same way and come back the same way;
   * the placement's flow family tells which word the unfinished filing carries. Absent on an
   * archived item means it was finished; present and true is the unfinished case.
   */
  discarded?: boolean
  /** Append-only history of notable events (blocked / unblocked / notes). */
  log?: ItemLogEntry[]
  /**
   * A lightweight checklist — sub-tasks that live inside the card. They are
   * never schedulable work: no placement, no WIP, no rollup.
   */
  checklist?: ChecklistEntry[]
  /**
   * Ticks on the exit criteria of the cells this card has sat in: at most 500, one per criterion.
   * They stay on the card when it leaves a cell and never affect status, rollup or WIP.
   */
  criteriaChecks?: CriterionCheck[]
}

/** The explicit board + cell a card sits in. One per board. */
export interface Placement {
  id: string
  boardId: string
  itemId: string
  /** The leaf lane (cell) the card sits in. */
  laneId: string
  /**
   * When the card entered that lane. Stamped on every lane change, and absent for
   * placements that predate it — so age is shown only where it is known, never invented.
   */
  laneEnteredAt?: number
  /**
   * The card's position within its lane — the order a person put it in. Positional, like
   * `Lane.order`, not a typed priority: the order cards sit in *is* how a board expresses
   * priority. Absent for placements that predate it, which keep their existing order.
   */
  rank?: number
}

/**
 * A dependency link between two items: the card that depends on another (`to`)
 * and the card it depends on (`from`). This is the only way two items are
 * connected. A link never implies a "blocked" status — blocking is an explicit
 * status set on a single item.
 */
export interface ItemLink {
  id: string
  /** The card depended upon. */
  from: string
  /** The card that depends on it. */
  to: string
  reason?: string
}

/** Structural (decomposition) and objective (attribution) relationships. */
export type EdgeKind = 'decomposition' | 'attribution'

export interface Edge {
  id: string
  kind: EdgeKind
  /** decomposition: parent; attribution: objective. */
  from: string
  /** decomposition: child; attribution: item. */
  to: string
}

/** Objectives and KRs are period-committed planning entities, never cards. */
export interface Objective {
  id: string
  title: string
  /** What the objective means, in the words of the people who set it. */
  description?: string
  /** The period it is committed for — see `Period`. A period is a record, not a label. */
  periodId: string
  /** Reading order within its period; lower comes first. Absent on data written before ordering. */
  order?: number
}

/**
 * A period: the window objectives are committed for.
 *
 * The window is what a period *is* now, so an objective has no target date of its own: it is due
 * when its period ends. The dates are ISO days, the same shape an item's target dates take — and
 * they are optional, because a period named before anyone has set its window is still a period,
 * and a date invented for it would be a guess dressed as a commitment.
 */
export interface Period {
  id: string
  name: string
  start?: string
  end?: string
}

/**
 * A key result: what an objective says it means, in the words of the people who set it.
 *
 * A line of text and nothing else. A number entered by hand cannot be connected to the work, so
 * it can disagree with the work and no test can find the disagreement. The completeness of an
 * objective is read from the initiatives that serve it instead — see `objectiveRollup`.
 */
export interface KeyResult {
  id: string
  objectiveId: string
  title: string
}

/** A board's own activity stream: card events and design changes, never a card's detailed log. */
export type BoardActivityKind = 'card.created' | 'card.updated' | 'card.deleted' | 'board.updated'

/**
 * One event in a board's activity stream.
 *
 * A card event carries only the item id; the title is resolved at read time. A deletion event
 * carries no item id, title or snapshot: deleted work leaves the stream anonymous. A design event
 * carries a short summary of what changed.
 */
export interface BoardActivityEvent {
  id: string
  boardId: string
  at: number
  actorId?: string
  /** The token an agent or script acted with, when the event came from one. */
  via?: string
  kind: BoardActivityKind
  /** The live card this event is about; never present on `card.deleted`. */
  itemId?: string
  /** A short, past-tense sentence for a `board.updated` event. Never card field values. */
  summary?: string
}

export interface FlowState {
  users: User[]
  issueTypes: IssueType[]
  boards: Board[]
  /** The lane trees: one initiatives flow per board, one or more cards flows. */
  flows: BoardFlow[]
  lanes: Lane[]
  items: Item[]
  placements: Placement[]
  /** Structural + objective relationships (hierarchy, attribution). */
  edges: Edge[]
  /** Item-to-item links: dependency relationships only. */
  links: ItemLink[]
  objectives: Objective[]
  /** The named windows objectives are committed for. One per period name in the workspace. */
  periods: Period[]
  keyResults: KeyResult[]
  /** Reusable board designs. Part of the workspace's data, not of any one board. */
  boardTemplates: BoardTemplate[]
  /** Workspace categories that organize boards by org structure; General is built in. */
  boardCategories: BoardCategory[]
  /** Workspace labels that add cross-team context to boards. */
  boardLabels: BoardLabel[]
  /**
   * The board activity stream. Optional because a workspace written before this feature has none;
   * an absent stream reads as empty. It is a local cache on an instance and the persisted stream on
   * a static deployment.
   */
  boardActivity?: BoardActivityEvent[]
}
