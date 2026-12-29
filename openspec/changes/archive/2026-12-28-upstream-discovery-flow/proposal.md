# Proposal

## Why

The four-stage flow mixes uncommitted options with delivery work: Backlog holds raw ideas and shaped
options beside a committed delivery queue, and Done conflates internal completion with the end of
delivery. Separating each board's own discovery flow from its delivery flows makes the commitment
point explicit while keeping discovery out of the delivery readings that management relies on.

## What Changes

- **A contained discovery flow on every Team and Program board.** Each board owns exactly one
  discovery flow with three fixed stages — **Ideas**, **Explore** and **Ready to commit**. Its work
  is contained to that board; there is no shared upstream board or cross-board commitment route.
- **Three fixed delivery stages.** Each delivery flow has **Committed**, **In progress** and
  **Done**. **Backlog** leaves delivery and becomes discovery work. **BREAKING** for stored stage
  values, existing columns and templates; a migration carries existing uncommitted Backlog work into
  the board's discovery flow.
- **A board-local commitment gate.** An option leaves discovery only from **Ready to commit** and
  enters a delivery flow on the same board. Every own delivery flow is an open target — no
  acceptance or opt-in control. A Team board chooses between its Initiatives flow and its Cards
  flows; a Program board has only its Initiatives flow. One option commits to one delivery flow.
  Committing to the Initiatives flow turns it into an Initiative whose child cards may spread
  across several Cards flows and roll up there; a task-sized option commits directly to a Cards
  flow and stays a card. The gate checks the Definition of Ready exit criteria and the target
  flow's WIP policy, moves the existing placement, records commitment in history and cannot be
  reversed by dragging back.
- **One type vocabulary.** Discovery options may carry any existing workspace card type or None;
  there is no discovery type taxonomy. The reserved **Initiative** type is applied only when an
  option commits to the Initiatives flow, with the old label kept in history; initiative kinds are
  available only after that. Type never chooses the destination or shape.
- **Discovery is a working board view with a read-only end-to-end view.** A Team or Program board
  offers **Discovery** (Ideas / Explore / Ready to commit), **Delivery** (the existing board flows)
  and **End-to-end** (a read-only composition of that board's own discovery flow, commitment gate
  and delivery flows).
- **Delivery readings ignore discovery work.** Timeline, Planning, Flow, Work map and Dashboard stay
  focused on Delivery: discovery options, moves, assignments, dates and abandonments never appear,
  count or affect their readings.
- **Archive accepts abandoned discovery work.** An option discarded from any discovery stage leaves
  the active board, appears in that board's Archive as **Discarded** with its optional reason, and
  can be restored to discovery.

Explicitly out of scope for now:

- Discovery-specific minimum-options limits, option expiry/time guillotine, replenishment
  automation, discard-rate or other discovery analytics.
- Discovery work on Search, My work, Today, inbox/notifications, warnings/health, dependencies or
  integration/API surfaces beyond the shared workspace model.
- Any cross-board discovery pool or commitment route; Portfolio boards do not gain a discovery flow.
- A third type or lifecycle vocabulary, or changes to card types and initiative kinds themselves.

## Capabilities

### New Capabilities

- `discovery-flow`: a board's discovery flow, its option types and views, the board-local
  commitment gate into delivery flows, end-to-end reading, Archive handling for abandoned options.

### Modified Capabilities

- `board-model`: flow stage families replace the single four-stage shape; delivery stages become
  Committed / In progress / Done; a board owns its discovery flow and delivery flows.
- `metrics`: Flow reads delivery flows only; lead time starts at commitment into a delivery flow and
  discovery time enters no delivery reading.
- `timeline`: Timeline shows only delivery work and excludes discovery options, dates and counts.
- `initiative-planning`: Planning reads delivery work only; discovery options and abandoned options
  never contribute to delivery history, clocks or forecasts.
- `work-map`: Work map reads live delivery initiatives and cards only; discovery options and their
  people stay absent.
- `dashboard-health`: Dashboard reads delivery work only; discovery options raise no health,
  attention or warning readings.

## Impact

Affected areas: board/flow/stage types and flow creation (Team and Program boards, templates and
migration), placement moves and commitment rules, item typing and history, Board view navigation
and URLs (including phone access), Archive outcome and restore, board/card/initiative drawers and
menus, persisted state migration and server workspace validation/sync, and the filtering seams for
Timeline, Planning, Flow, Work map and Dashboard. Existing specs and guides that name Backlog or Not
Started as delivery stages need updating to the delivery stages and the discovery boundary.
