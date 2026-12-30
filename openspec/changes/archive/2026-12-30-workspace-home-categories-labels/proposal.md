# Proposal

## Why

Workspace Home is the first screen people see, but its large cards and plain white surfaces stop
scaling once a workspace holds dozens of boards. Boards are only separated by type, with no
workspace-wide way to group them by the organisation's structure or filter them by context. The
current grid also spends too much space on each board and gives every card the same visual weight.

## What Changes

- Rename the board-grouping concept from collections/departments to **Categories**: workspace-level
  org-structure groups such as Engineering, Product or Design, with **Unfiled** as the virtual top
  category for a board with no category. One board belongs to at most one category.
- Add workspace-level **Labels** for cross-team context (Customer-facing, Internal, Q4 planning,
  Experimental, Compliance). A board can carry many labels; categories and labels are filtered
  together.
- Rebuild Workspace Home as a dense, coloured board library: a left rail with All boards, Today,
  Files, Templates, Categories and Labels; a 2-column Favorites card section; a 3-column All boards
  card grid; and a compact List view. Remove the page statistics strip, local Filter boards field,
  Sort and Organize controls.
- Give Board cards one consistent, compact anatomy: a clear kind badge with icon and Team / Program /
  Portfolio words separate from the board title, fixed reserved description area, structured
  factual reading strip (including zero counts), category and labels footer, and only favorite +
  kebab actions. No judgemental reading such as “All healthy”.
- Use fixed colours and icons for board kinds everywhere (Team = emerald Users, Program = sky
  Network, Portfolio = violet Layers) and add colour through tinted home surfaces, kind accents,
  Favorites panel and reading-cell tints, in light and dark themes.
- Make Templates a first-class Workspace Home destination managed in the same rail, with compact
  template cards and the existing template editor actions.
- Persist categories and labels in the workspace vocabulary document and board assignments in the
  board design document, with migration, import/export, validation, roles and sync coverage.

## Capabilities

### Modified Capabilities

- `board-home`: organized board library, card/list layouts, categories, labels, dense colour system
  and home-level template management.
- `board-model`: board category and label vocabulary with board assignments and migration.
- `sync`: vocabulary carries category and label definitions; design carries board assignments.

## Out of Scope

- Manually sorting or reordering boards, categories or labels (no move up/down controls).
- A separate Organize mode or drag-and-drop organizer.
- Changing board attention, rollup, WIP, work-map, discovery or template-editor semantics.
- A workspace-wide Archive view; the existing board-scoped Archive stays as it is.
- Changing the global top bar on board surfaces, apart from keeping Workspace Home free of a
  workspace selector or Today link.
