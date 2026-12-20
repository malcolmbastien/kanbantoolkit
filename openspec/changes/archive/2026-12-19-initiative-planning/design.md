# Design

## Population and delivery units

A board's Planning reading uses its own initiatives flow: initiative-type items placed on the board,
**including archived completed initiatives** so filing a delivered outcome away does not erase it
from history. Only the roots within that population count as delivery units: an initiative nested
under another on the same board is part of its parent's outcome, while a team initiative whose
parent sits on a program board is that team's own unit.

An initiative's leaves are its decomposition leaves, skipping any discarded branch. A root with no
work below it is its own unit read from its placement. A discarded initiative is never delivered;
an archived completed initiative is.

## Clocks and grain

- **Commitment** — the earliest recorded commitment of any leaf, where a leaf's commitment is its
  first exit from Backlog (or creation, when it was created straight into a committed column). A no-work
  initiative uses its own placement/moves.
- **Delivery** — when the last leaf reaches Done; completion is the latest leaf finish stamp
  (`resolvedAt` for cards, Done-cell arrival for a no-work leaf initiative). Archiving is not the
  delivery timestamp.
- **Delivery time** — delivery minus commitment, in days.
- **Grain** — four-week (28-day) periods because initiative delivery is slower than card flow.
  Windows are 6, 12 or 24 periods, or all recorded history capped at 26 periods.
- No new model field, estimate, target or snapshot is stored. Missing move history leaves commitment
  unknown (and suppresses delivery-time/forecast claims); delivery still comes from Done stamps.

## Component read and missing leaves

An initiative's leaves can live on another board. On an instance the Planning view asks
`GET /api/workspace/movements` with no `boardId`, which reads the workspace's moves in the same shape
Flow already consumes; a static build/demo falls back to the browser's local logs. Local and remote
moves are merged by log entry id before building records.

## Forecast model

Monte Carlo (5,000 seeded trials) over the delivered-per-period counts in the selected window:

- **When all open initiatives are done** — draw periods with replacement until the open scope is
  consumed; report p50/p85/p95 periods and dates. Scope is committed open initiatives, with an
  optional include-Backlog toggle shared with the UI (Backlog adds uncommitted roots).
- **Capacity by a date** — draw full periods until the date plus a partial final period drawn in
  proportion to its fraction of a period; report the count that can be delivered at 50/85/95%
  confidence and the share of trials delivering at least a planned count.
- Thresholds are 4 periods and 3 delivered initiatives; thinner history is refused with what is
  missing rather than shown as a confident range.
- **Likely finish** on an open row is a reference, not a per-item simulation: commitment plus the
  window's p50/p85 delivery times; past a mark it says so rather than moving a date forward.

## View and navigation

`Planning` is a lazy board view (`?view=planning`) on team and program boards; a portfolio holds no
own initiatives and keeps its strategy map. On a phone the five view-bar places become Board,
Dashboard, Timeline, Planning, Flow; board Archive and board Search sit in More. The reading is in
the URL (`periods`, `kind`) and validated against the board's vocabulary.

## API note

`readMovements` takes an optional board id. With one it keeps the board-scoped reading Flow uses;
without one it reads all moves for workspace items. The existing board route remains unchanged.
