# Design

## Program graph

`src/domain/programWorkMap.ts` is framework-free. It takes the board, boards, items, edges, links,
placements, lanes and issue types. Its initiative nodes are the live initiatives placed on the
program board (`boardInitiatives`) with their rollup stage. For each, it walks `descendants`:

- Archived items and sub-tasks are skipped.
- An item contributes a team only when it is placed in a delivery stage on a live **team** board;
  discovery options and work on program/portfolio boards are not teams.
- Each contributing team becomes one `team:<boardId>` node and one contribution edge per program
  initiative, recording the contributing item ids. Team first-seen order and initiative placement
  order stay deterministic.
- Upstream `openDependenciesOf` are followed from the program initiative and each contributing
  item. A live target placed on a live team board yields a `dependency` edge scoped to that
  program initiative; same-team edges are skipped, chain steps continue from the target team with
  cycle protection, and a team with no contribution still appears as a dependency-only team.

The output carries no users or assignees and is shared by Map, List and inspectors.

## Shared layout and view

`layoutProgramWorkMap` feeds the initiative nodes and team nodes into `layoutWorkMapGraph` from
`workMapLayout.ts`, so the Program map inherits the deterministic bounded force layout, overlap
resolution and card-avoiding edge routing. `ProgramWorkMapView` is chosen by the existing lazy
`WorkMapView` when the board band is `program`. It follows the team view's Map/List switch (List
by default on a phone), pan/zoom/fit, search, selection dimming, summary and legend, without any
person UI.

Inspectors are read-only except **Open initiative** on a program initiative, which opens the
normal item drawer. A selected program initiative highlights its contribution and dependency
chain; a selected team highlights its incident contribution and team-dependency edges. Search
matches team or initiative names and lights the connected nodes and edges. `boardViews` offers
Work map on team and program boards, `store.setWorkMap` refuses only a portfolio, and the canonical
URL/title remain `?view=workmap` / `<Board> · Work map`.
