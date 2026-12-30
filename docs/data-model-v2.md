# Kanban Toolkit — generic model (v2)

> Supersedes the fixed `initiative > epic > story` hierarchy. Types are user-defined labels;
> hierarchy is structural; a card's board and cell are **placement** records; board columns are a
> **recursive lane tree** split locally.

## Entities

```
IssueType  { id, name, color, icon? }                       # custom card types, editable in-app
BoardCategory { id, name }                                  # workspace org category; General is built in first
BoardLabel { id, name, color }                              # workspace context label
InitiativeCategory { id, name, color, icon? }               # a board's own initiative categories
Tag        { id, name, color, icon? }                       # board vocabulary, optional icon
Board      { id, name, band: team|program|portfolio, description,
             boardCategoryId?, labelIds?, linkedWorkflows?, initiativeCategories?, tags?, ... }
BoardFlow  { id, boardId, kind: cards|initiatives|discovery, name, order,
             description?, color?, icon? }                  # one lane tree each
Lane       { id, boardId, flowId, parentId, order, name,     # recursive tree, inside one flow
             orientation?, stage?, wipLimit?, description?, kind?,  # Queue/Active is kind
             exitCriteria? }                                # criteria a card meets before leaving
Item       { id, title, description?, typeId, createdById?, initiativeCategoryId?,
             tagIds?, assignees?, priority?, targetStartDate?, targetEndDate?,
             dueDate?, externalLabel?, externalUrl?, blocked?, blockedReason?,
             archived?, archivedAt?, discarded?, createdAt, updatedAt?, checklist?, criteriaChecks?, log? }  # no board/state/level field
Edge       { decomposition | dependency | attribution }
Placement  { id, boardId, itemId, laneId }                  # the card's board + cell
Attachment { id, itemId, fileName, contentType, size, sha256?, createdAt, createdById? }
```

## Rules

- **One parent, many children.** `setParent` replaces any existing parent; a card has at
  most one.
- **Inline references live in the description, not as edges.** A description may store an `@`
  teammate tag and a `#` card reference as private markdown links whose target is `user:<id>` or
  `card:<id>` and whose label is the fallback name or title. Renderers resolve the
  current name or title, and a card chip also shows a live badge for the target's derived status;
  card **Mentions** and **Mentioned by** are derived by reading the
  descriptions, with no link record to drift. Neither affects status, rollup, dependencies, WIP,
  flow metrics or exports of the graph. Comments keep `@Name` text with their `mentions` user ids.
- **A dependency runs across the decomposition, never along it.** A link may not join an item to
  its own parent or to anything below it, and may not close a loop through links already made.
  `canDepend` is the one rule, read by the picker and the store; a refused link writes nothing.
- **Aggregation links target workflows, not whole boards.** `Board.linkedWorkflows` holds
  `{ boardId, flowId }` links on a **program** board: a team board offers its initiatives flow and
  every cards flow, while another program offers its initiatives flow. A **portfolio** links no
  workflows and stores no links; its population is only the initiatives mapped to its objectives.
  The same board may appear more than once with different flows, never with the same workflow
  twice, and the board graph stays acyclic. Removing a board or flow removes links to it.
- **A board carries flows, and every lane names its own.** One **initiatives** flow (the external
  representation), one or more **cards** flows (the team's own column sets), and one **discovery**
  flow on every Team and Program board (Ideas / Explore / Ready to commit). Delivery flows use
  Committed / In progress / Done; a Portfolio owns no discovery flow. A lane belongs to exactly
  one flow, and a subtree never mixes flows, so a lane walk is given a flow id rather than a kind.
  A card keeps one placement per board. Only committing a Ready to commit option crosses from
  discovery into one own delivery flow; delivery-to-discovery moves are refused.
- **Lanes are a recursive tree.**
  - A lane with **no children is a cell**. Placements reference cells.
  - A lane with children is a **container**; `orientation` says how children are arranged:
    `columns` (side by side) or `rows` (stacked).
  - Any **cell can be split** into a container of either orientation (its cards move into
    the first sub-lane); containers can gain **added** sub-lanes. Splits are local, so the grid
    is **non-uniform** — exactly LeanKit.
  - A cards-flow lane may be marked **Queue** or **Active** (`kind?`) in its lane settings: work
    waits in a queue and is done in an active lane. An unmarked lane takes its stage default —
    Queue in Committed, Active in In Progress and Done — and splits inherit the nearest marked
    ancestor's mark; the initiatives and discovery flows offer none. A move stamps the kind it
    landed in, so flow readings keep the marking the card actually sat in.
  - A cell may list **exit criteria** (`exitCriteria?`: at most 50, each an id and a line of at most
    2,000 characters), what a card meets before moving forward out of the cell. A card carries its
    ticks on them (`criteriaChecks?`: at most 500, one per criterion, time, optional person and
    note); a tick stays on the card when it leaves the cell. A card cannot move forward out of its
    cell (to a later stage) while any criterion is unticked — the move rule refuses it
    (`exit_criteria_open`), names the cell and the count, and a WIP reason does not waive it; moving
    backwards to an earlier stage or repositioning within the cell still works, and entering a cell
    is not checked. A child cell inherits every ancestor's criteria, root first and then its own,
    without copying them; editing the parent updates its descendants. Each criterion carries the
    lane that lists it, so when any is inherited the Full card checklist and the drawer rows tag
    it with the applying column name (via Dev); a single cell’s own list repeats no name. An
    inherited criterion gates only leaving the lane that owns it: moving between sibling
    subcolumns inside that lane is allowed, while the departing subcell's own criteria still gate
    leaving that subcell. Dragging a card or group
    forward over a later cell previews that same refusal —
    the gap turns rose and a hint in front of the dragged card names the cell and remaining count,
    with a no-drop cursor — while the drop still raises the notice. The cell's info tooltip
    lists its policy and its exit criteria in a section below it. The card face shows the checklist itself at Full, below the footer, with a tickable
    row per criterion, and a chip with ticked/total counts at Summary and Compact while Mini keeps
    the counts only in its accessible name and hover reading; amber while any remain, emerald once
    all are done. Ticking or unticking appends an `edited` history entry naming the criterion. A
    refused move shows a visible notice naming
    the card, the cell and the unticked criteria; it dismisses itself after a short timer. No
    status, rollup, WIP or warning reads them.
    Templates carry none of this; copied cells and boards give their criteria fresh ids.
  - **All design actions live behind edit mode.**
- **Files belong to cards.** An `Attachment` is a record of bytes kept by the server's storage — an
  S3-compatible bucket or a local filesystem store — reached through a short-lived signed address,
  never part of the workspace document. The workspace's read-only Files view indexes those records.
- **Watching and notifications read one outbox.** `ItemWatch { userId, itemId, sinceSeq }` is a
  person's interest in one item from a position; `InboxTarget { eventId, userId, kind }` addresses a
  mention or an assignment/removal event to a person without requiring a watch. Both sit beside the
  outbox (`outbound_events`) rather than forming a second history; the email digest reads the same
  events. The inbox omits events whose actor is the reader. The inbox cursor (`inbox_cursor`)
  marks everything up to a position read.
- **The demo keeps no second record.** A static browser derives Today, watches, the inbox and direct
  notices from the workspace and item history; only the watch list, when watches began and the read
  cursor are this browser's local state.
- **A checklist point may name a person, a day and a time.** `ChecklistEntry { id, text, done,
  assigneeId?, dueDate?, doneAt? }`: the person is a `users` id, the day is `YYYY-MM-DD`, and
  `doneAt` (milliseconds) is stamped when the point is ticked and cleared when it is unticked. A
  point is still not work of its own: no placement, no WIP, no effect on rollup.
- **Types are labels.** Columns come from the board's lane tree, not the type.
- **Derived facts (not stored):**
  - `depth(item)` = distance from a root via decomposition — replaces the old level.
  - `statusOf(item)` = the `stage` of the top-level column the card's cell sits under
    (sub-lanes inherit it); dependency state is arithmetic over two cells.
  - attribution never counts as work.
- **Placement is explicit but many-to-many.** One placement record per board.
- **Categories organize boards; labels add context.** `boardCategories` and `boardLabels` are
  workspace vocabulary lists; **General** (`boardCategoryId` `general`) is built in, always first
  and never renamed or deleted. A board has one live `boardCategoryId` (missing or stale reads and
  migrates to General) and many deduped `labelIds` (unknown ids ignored). Deleting another category
  returns its boards to General; deleting a label removes it from boards. Definitions travel in the
  workspace vocabulary document and assignments in the board design document. Archived boards are
  read from the Archived button on Workspace Home's type-filter row (scoped to the current category
  or label selection) and are read-only in every field and card — only unarchiving writes, and it
  cannot carry other edits.
- **Templates describe cards flows.** `TemplateFlow { key, kind, name, order }` and
  `TemplateLane.flowKey`; the initiatives flow a board starts with is the standard one and is never
  captured. A template lane carries the same Queue/Active `kind?` as a board lane — unmarked lanes
  follow the stage default — and a board made from the template inherits its marks.
- **WIP limits** are per-lane `wipLimit`s, and a board's `wipEnforcement` decides what they do:
  `visualize` tints a lane at or over its limit and lets moves through, `justify` holds a move
  until a reason is given, `block` refuses it. The rule lives in `moveCard`, which answers
  whether the move happened.

## What changed from v1

| v1 | v2 |
|---|---|
| `Item.type` (initiative/epic/story/defect) | `Item.typeId` → custom `IssueType` |
| resolution L1/L2/L3 + derived level | removed; `depth` is the structural fact |
| `Board.resolution` + `scopeId` | `Board` owns a recursive lane tree |
| scope ∩ level == resolution | `Placement` records (one per board) |
| lifecycles keyed by resolution | top-level columns carry the `stage`; sub-lanes inherit |
| `LimitPolicy` | `Lane.wipLimit` |
