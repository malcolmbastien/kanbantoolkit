# Design

## Context

See `proposal.md` for why. Today every board flow uses one four-stage `Stage` union
(`backlog | notStarted | inProgress | done`), `Lane.flowId` names a `BoardFlow` of kind `cards` or
`initiatives`, and almost every reading treats any placement as delivery work. `Placement` is one
per item per board, and stage drives status, rollup, WIP defaults, metrics, Timeline, Planning,
Work map and Dashboard. Filing away derives `completed` from Done and calls everything else
`discarded`.

## Goals / Non-Goals

**Goals:**

- A board-owned discovery flow with three stages on every Team and Program board.
- Delivery flows with three stages and one board-local commitment rule into any own delivery flow.
- One type vocabulary reused on discovery options; no discovery kinds.
- Discovery, Delivery and read-only End-to-end views on the same board.
- Abandoned discovery options filed in Archive as Discarded and restorable.
- Delivery readings ignore discovery work; no discovery work leaks into Timeline, Planning, Flow,
  Work map or Dashboard.

**Non-Goals:**

- Discovery minimum-options limits, expiry/time guillotine, replenishment automation or discovery
  analytics.
- Cross-board discovery pools, cross-board commitment routes or Portfolio discovery flows.
- Discovery work in Search, My work, Today, inbox/notifications, warnings/health, dependencies,
  integrations/API extensions or board templates.
- A new type/kind vocabulary or a lifecycle on card types.

## Decisions

### Flow families and stage families

- Introduce a flow family: the existing `cards` and `initiatives` flows are **delivery** flows; a
  new `discovery` flow kind is the **discovery** family. `BoardFlow` gets the family and
  `Stage` becomes a union of two disjoint stage sets:
  - discovery: `ideas`, `explore`, `readyToCommit`
  - delivery: `committed`, `inProgress`, `done`
- Each Team/Program board gets exactly one discovery flow. Team board delivery flows remain its
  initiatives flow plus its cards flows; a Program board keeps only its initiatives delivery flow;
  Portfolio boards are unchanged.
- `effectiveStage`, `movesBackward`, lane defaults, rollup and move gating read the stage family
  rather than assuming four stages. A stage from one family cannot be descended into from another:
  normal board drags stay inside a flow family; crossing discovery → delivery exists only through
  the commitment operation.
- Splits, cells, column properties, WIP limits, policy text and exit criteria stay the same lane
  mechanics within discovery. The Queue/Active mark remains cards-flow-only; discovery lanes do not
  carry it because it is a delivery reading.
- The discovery flow is standard board infrastructure, like the initiatives flow: templates keep
  describing the cards flows, and a board made from a template receives the standard discovery
  flow.

### Delivery stage semantics

- Delivery stages are **Committed**, **In progress** and **Done**. The old Not Started stage maps
  to Committed; old In progress and Done keep their meaning. Backlog leaves delivery.
- Delivery rollup for an initiative reads only delivery leaves: committed leaves count as
  committed, In progress leaves as started, Done as finished. Discovery options never roll up into
  a delivery initiative's section or status.
- Delivery move/exit-criteria rules keep their current shape over the three delivery stages; the
  Queue default becomes Committed for cards flows and Active for In progress and Done.
- Metrics clocks use delivery entries: commitment is first entry into a delivery flow's Committed
  stage (or creation in a committed delivery stage); cycle time is first entry to In progress.
  Discovery stages before commitment enter neither.

### Commitment operation

One pure domain rule, read by the UI and the workspace API (as with `moveCard` and
`promoteToInitiative`), plans a commitment:

1. Confirm the option is placed in this board's discovery flow at a `readyToCommit` cell.
2. Resolve the target to one delivery flow of the same board. Any own delivery flow is valid; no
   per-flow capability is stored. A Program board only has its Initiatives flow. If several are
   possible the caller supplies one; if none is supplied the first/only delivery flow is used only
   when there is exactly one.
3. Check the Ready to commit cell's exit criteria (including inherited ancestors within discovery)
   and the target Cards flow's WIP policy at the landing cell. Initiatives sections stay
   warning-only as they are today. Refuse the whole act before writing anything.
4. Plan the destination:
   - Cards flow: keep the item a card and keep its card type or None; land in the first leaf of the
     flow's Committed stage.
   - Initiatives flow: apply the existing promotion rule to the reserved Initiative type, record
     the old type label in history, leave initiative kind unset, and land in the Committed section's
     first cell. A childless Initiative can sit in Committed and later decompose; child cards may be
     placed in any of the board's Cards flows.
5. Rewrite the existing placement's `laneId` (same board, same placement id), timestamp/rank it,
   and record one move entry carrying the discovery source stage and delivery destination stage.
   The item id and all relationships survive; nothing is copied.

`moveCard` and drag handlers refuse a delivery → discovery lane transition. A committed item
leaves delivery only through the normal delivery actions (archive/discard after commitment), not
by moving back to discovery.

### Type reuse

- Discovery option creation defaults to the workspace None type unless a person chooses an existing
  card type. The drawer and card face reuse the existing type picker/display; discovery hides the
  reserved Initiative type and never shows board initiative kinds.
- Commitment to a Cards flow changes nothing about the type. Commitment to the Initiatives flow
  reuses the promotion seam to set the reserved Initiative type and log the previous card type;
  the board's initiative kinds become available on the Initiative after commitment.
- No new entity, enum or vocabulary is added for discovery.

### Views and routes

- The existing board working view becomes the **Delivery** view (same `view=board` and flow-tab
  URLs) and keeps its Initiatives and Cards flow tabs. Discovery work is not rendered there.
- Add two sibling board views for Team and Program boards:
  - **Discovery** (`view=discovery`) — a working surface for the board's discovery flow only:
    Ideas, Explore and Ready to commit columns, `New option` creates in Ideas' first cell, and lane
    splits/properties/exit criteria/WIP/drag within discovery work as on the board's cards flows.
    Delivery flow tabs and create Card/Initiative actions are absent here.
  - **End-to-end** (`view=end-to-end`) — a lazy, read-only composition of this board's discovery
    stages, commitment gate and every own delivery flow (initiatives plus cards flows, or only the
    Program's initiatives flow). No editing, dragging, committing or creation; opening an item
    opens its drawer for reading/navigation through the owning view.
- Both views are added through `boardViews` so wide navigation, the phone view bar/More sheet and
  `useUrl` share one list and URL rule. Existing Timeline/Planning/Flow/Work map/Dashboard remain
  unchanged in placement and behavior except for filtering discovery work.

### Delivery-only filtering

Define one domain predicate for delivery work: an item is delivery work on a board when its
placement on that board sits in a lane whose flow family is delivery (and, where an initiative or
card type is expected, the existing type filter still applies). Delivery readings consume this
seam instead of casting a placement to a stage:

- Timeline: item/dated-descendant input, undated tray and dated/undated/archived counts consider
  only delivery placements on the board and delivery descendants from other boards.
- Planning: initiatives and leaves are delivery placements only; abandoned discovery options are
  not archived completed initiatives and never enter delivery history.
- Flow: cards-flow readings and Program linked-workflow readings ignore discovery flow data and
  moves; legacy stage logs are normalized at migration so old Backlog moves do not count as
  delivery commitment.
- Work map: node/person graph and inspector rows derive only from delivery placements.
- Dashboard: initiative table, attention tiles, review list and warning inputs derive only from
  delivery placements; discovery blockers/dates/assignments raise nothing.

Discovery options stay outside delivery rollup and status in shared derivations; tests cover each
seam rather than relying on each component to repeat a filter.

### Archive and restore for discovery

- Filing an option from any discovery stage always records `discarded: true` (never completed);
  it keeps its placement (so the board Archive lists it) while `archived` removes it from live
  Discovery and End-to-end views. The existing optional reason and history entry are kept; the
  discovery More menu offers **Discard**, never Archive or Completed.
- Archive listing already reads archived items placed on the board; it must include discovery
  placements alongside delivery filed work and label them **Discarded**. Search and Restore work
  the same. Restore clears `archived`/`discarded` and returns the placement to its preserved
  discovery cell; if that cell was removed while archived, the existing fallback picks the stage's
  first cell (or the store refuses to restore as today for missing parents).
- Auto-archive remains delivery-only because it requires a resolved Done stage; discovery options
  are never auto-filed.

### Persistence and migration

- Bump `PERSIST_VERSION` and extend server validation/read/write for the new flow kind and stage
  values. Existing persisted stage values are migrated once:
  - Create a standard discovery flow with Ideas/Explore/Ready to commit for every Team and Program
    board.
  - In every delivery flow, rename `notStarted` to `committed`, keep `inProgress` and `done`, and
    remove the old `backlog` top-level stage from the delivery tree.
  - Move existing uncommitted Backlog **cards** to the new discovery flow's Ideas first cell with
    their item ids, types, history and placements preserved; record a history note that they came
    from Backlog. Old Backlog splits/columns are not retained because discovery has its own fixed
    three stages.
  - Existing Backlog **Initiative** items (reserved Initiative type) are handled by converting them
    to discovery options in Ideas with the old type label recorded in history; their child rows
    stay linked but delivery readings ignore discovery placements. Any item migration that cannot
    preserve a parent rule is filed in the board Archive rather than breaking the hierarchy.
  - Templates drop the Backlog root stage and map Not Started to Committed; templates do not carry
    a discovery flow.
- Existing move-log entries carrying old stage names are normalized for delivery readings:
  `notStarted` reads as committed, old `backlog`/discovery moves are pre-commitment and excluded
  from delivery metrics. The migration is one-way; backup/export keeps the migrated workspace
  shape. Seed/demo data is updated to the new flow shape.

## Risks / Trade-offs

- **Old Backlog column designs are discarded** → preserve item identity/history and note the
  move; document that custom splits under Backlog are not migrated, and keep backlog items in Ideas
  where a person re-arranges them.
- **Every existing stage reading assumes four values** → centralize stage-family predicates and
  delivery-work filtering; add focused unit tests for rollup, move gating, metrics, Timeline,
  Planning, Work map and Dashboard plus migration tests.
- **A read-only End-to-end view could grow expensive** → compose only this board's flows and
  reuse the board model/read selectors; lazy-load as Work map does.
- **Persisted/server stage validation diverges between runtimes** → update shared validation and
  migration once for both Worker and Node entry; API tests cover old and new stage values.
- **Archive restore into a removed discovery cell** → reuse the stage's first-cell fallback and
  cover restore tests for a deleted split.

## Migration Plan

Ship the flow/stage model and persistence migration together with the views and filters:
1. Domain types/stage families and migration (old persisted state, server validation, templates,
   seed/demo) with tests.
2. Discovery flow creation, Discovery/Delivery/End-to-end routing and lane editing.
3. Commitment rule, type conversion, store/server actions and history.
4. Archive discard/restore for discovery.
5. Delivery-reading filters and metric clock updates.
6. Guides, AGENTS references and affected OpenSpec wording (Backlog → discovery boundary, Not
   Started → Committed) in the same change.

Rollback follows the normal workspace restore/backup path; a downward migration is not added.
