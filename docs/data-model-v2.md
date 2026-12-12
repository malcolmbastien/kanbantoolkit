# Kanban Toolkit — generic model (v2)

> Supersedes the fixed `initiative > epic > story` hierarchy. Types are user-defined labels;
> hierarchy is structural; a card's board and cell are **placement** records; board columns are a
> **recursive lane tree** split locally.

## Entities

```
IssueType  { id, name, color }                              # custom, editable in-app
Board      { id, name }
BoardFlow  { id, boardId, kind: cards|initiatives, name, order }  # one lane tree each
Lane       { id, boardId, flowId, parentId, order, name,     # recursive tree, inside one flow
             orientation?, stage?, wipLimit?,                # stage lives on top-level columns
             kind?, exitCriteria? }                          # queue|activity; at most 50 criteria
Item       { id, title, typeId, createdById?, assignee?, ... }   # no board/state/level field
Edge       { decomposition | dependency | attribution }
Placement  { id, boardId, itemId, laneId }                  # the card's board + cell
```

## Rules

- **One parent, many children.** `setParent` replaces any existing parent; a card has at
  most one.
- **A dependency runs across the decomposition, never along it.** A link may not join an item to
  its own parent or to anything below it, and may not close a loop through links already made.
  `canDepend` is the one rule, read by the picker and the store; a refused link writes nothing.
- **A board carries flows, and every lane names its own.** One **initiatives** flow (the external
  representation: typed sections, cells initiatives are arranged in) and one or more **cards**
  flows (the team's own column sets). A lane belongs to exactly one flow, and a subtree never
  mixes flows, so a lane walk is given a flow id rather than a kind. A card keeps one placement
  per board, so it is in exactly one cards flow and a move between cards flows is a move.
- **Lanes are a recursive tree.**
  - A lane with **no children is a cell**. Placements reference cells.
  - A lane with children is a **container**; `orientation` says how children are arranged:
    `columns` (side by side) or `rows` (stacked).
  - Any **cell can be split** into a container of either orientation (its cards move into
    the first sub-lane); containers can gain **added** sub-lanes. Splits are local, so the grid
    is **non-uniform** — exactly LeanKit.
  - **All design actions live behind edit mode.**
- **A checklist point may name a person, a day and a time.** `ChecklistEntry { id, text, done,
  assigneeId?, dueDate?, doneAt? }`: the person is a `users` id, the day is `YYYY-MM-DD`, and
  `doneAt` (milliseconds) is stamped when the point is ticked and cleared when it is unticked. A
  point is still not work of its own: no placement, no WIP, no effect on rollup.
- **A card may carry a colour and point to related cards.** `Item.color` is six lower-case hex
  digits without `#`; `Item.relatedIds` lists at most 200 other cards, never itself, never a repeat. A
  relation is stored on one card and reads the same from both (`relatedOf`); removing it removes it
  on both. It is a pointer, not a dependency: no effect on status, rollup, WIP or warnings.
- **A cell may say what it is and what a card meets before it leaves.** `Lane.kind` is `queue`
  (work waits here) or `activity` (work is done here); anything else is not stored.
  `Lane.exitCriteria` lists at most 50 `{ id, text }` (text at most 2,000 characters). A card keeps
  its ticks in `Item.criteriaChecks` (`{ criterionId, at, by?, note? }`, at most 500, one per
  criterion), so a tick stays on the card when it leaves the cell; the card panel lists the
  criteria of the cell the card sits in on the open board. Data and display only: no move is held
  or refused by an open criterion, and nothing affects status, rollup, WIP or warnings. Board
  templates do not carry kind or criteria, and a copied flow gets criteria with ids of their own.
- **Types are labels.** Columns come from the board's lane tree, not the type.
- **Derived facts (not stored):**
  - `depth(item)` = distance from a root via decomposition — replaces the old level.
  - `statusOf(item)` = the `stage` of the top-level column the card's cell sits under
    (sub-lanes inherit it); dependency state is arithmetic over two cells.
  - attribution never counts as work.
- **Placement is explicit but many-to-many.** One placement record per board.
- **Templates describe cards flows.** `TemplateFlow { key, kind, name, order }` and
  `TemplateLane.flowKey`; the initiatives flow a board starts with is the standard one and is never
  captured.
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
