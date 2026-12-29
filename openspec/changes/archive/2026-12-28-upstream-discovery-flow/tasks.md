# Tasks

## 1. Flow families, stages and migration

- [x] 1.1 Replace the single four-stage model with discovery (`ideas`, `explore`, `readyToCommit`)
  and delivery (`committed`, `inProgress`, `done`) stage families on `BoardFlow`/`Lane`, and make
  stage order, moves, defaults and rollup read the flow family; verify with `src/domain/flows.test.ts`,
  `src/domain/lanes.test.ts`, `src/domain/move.test.ts` and `src/domain/derive.test.ts`.
- [x] 1.2 Give every Team and Program board exactly one standard discovery flow when boards are
  created, duplicated or seeded, leaving Portfolio boards without one and keeping templates limited
  to delivery cards flows; verify with store/board/template domain tests.
- [x] 1.3 Migrate persisted workspaces, move-history stage values, templates, seed/demo and server
  workspace validation/read/write to the new flow and stage shape, including moving old Backlog
  cards/initiatives into discovery and mapping old Not Started to Committed; verify with migration,
  `server/workspace` and `server/v1` tests plus `npm run typecheck`.

## 2. Discovery working flow

- [x] 2.1 Add the board-local Discovery working view and creation of an option in Ideas with
  delivery flow tabs absent, verified by a component/e2e test that the three discovery stages render
  and a new option lands in Ideas.
- [x] 2.2 Make discovery lanes behave as board lanes — splits, column properties, policy, WIP
  limits, exit criteria and drags within the discovery flow — with no Queue/Active mark; verify
  split/move/exit-criteria tests and a Discovery view e2e scenario.
- [x] 2.3 Update the user guide/help for the Discovery view and its stages; verify `npm run
  docs:check` passes.

## 3. Option types and commitment gate

- [x] 3.1 Reuse the existing card-type vocabulary on discovery options with None as the creation
  default, hide the reserved Initiative type and initiative kinds in discovery, and confirm type
  changes never alter flow or stage; verify drawer/type-picker tests and a domain test that an
  option may stay None through Ready to commit.
- [x] 3.2 Implement one pure commitment rule that validates Ready to commit exit criteria, resolves
  any own delivery flow (the single Initiatives flow on a Program), applies target WIP policy,
  converts to the reserved Initiative type on the Initiatives destination while logging the old
  type, moves the existing placement and records commitment history; verify unit tests for Cards,
  Initiatives, multi-card rollup, refusals and no duplicate placement.
- [x] 3.3 Wire commitment to the option menu/drawer, store and workspace API with the open
  destination picker for Team boards and no picker for a Program's single route; verify store/API
  tests and an e2e commitment scenario from Ready to commit into both destination kinds.
- [x] 3.4 Refuse delivery-to-discovery drags and any direct move back into discovery after
  commitment; verify move-gating unit tests and an e2e drag-refusal check.
- [x] 3.5 Document the commitment point and option type reuse in the guides; verify `npm run
  docs:check` passes.

## 4. Board views and navigation

- [x] 4.1 Add Discovery (`view=discovery`), Delivery (existing `view=board` with flow tabs) and
  End-to-end (`view=end-to-end`) board views through `boardViews`, URL parsing/normalising and phone
  view access; verify `boardViews`/URL tests and wide/phone e2e navigation checks.
- [x] 4.2 Build the read-only End-to-end composition of the board's discovery stages, gate and own
  delivery flows, with no edit, drag, create or commit controls; verify component and e2e tests that
  items open the drawer read-only and workspace data is unchanged.
- [x] 4.3 Update the user guide for the three board views; verify `npm run docs:check` passes.

## 5. Archive for abandoned discovery work

- [x] 5.1 Make filing an option from any discovery stage record it as Discarded with its optional
  reason, preserve its placement, and offer Discard rather than Archive in the discovery menu;
  verify domain/store tests for outcome and history.
- [x] 5.2 Show discarded discovery options in the board Archive beside filed delivery work, never
  as Completed, and restore them to their previous discovery cell (falling back to the stage's
  first cell when removed); verify Archive component/store tests and a restore test.
- [x] 5.3 Confirm auto-archive and delivery completion never treat a discovery option as done or
  auto-file it; verify auto-archive and archive-outcome tests.

## 6. Delivery readings stay Delivery-only

- [x] 6.1 Introduce the shared delivery-work predicate and use it in delivery rollup and status
  derivations so discovery placements are ignored; verify domain tests for rollup, status and
  filtering.
- [x] 6.2 Exclude discovery work from Timeline (rows, markers, undated tray and all counts) and
  Work map (nodes, people, inspector rows); verify their unit tests and targeted e2e scenarios.
- [x] 6.3 Update Flow and Planning to read delivery flows only, start lead time at entry into
  Committed, exclude discovery moves/time from Flow efficiency and forecasts, and drop delivery
  Backlog health; verify metrics, Flow/Planning and program-flow tests.
- [x] 6.4 Exclude discovery options, dates, assignments, blockers and abandonments from Dashboard
  tables, attention tiles, warning inputs and health counts; verify dashboard-health tests.
- [x] 6.5 Update the affected guide sections (Timeline, Planning, Flow, Work map, Dashboard) to say
  they read delivery work only; verify `npm run docs:check` passes.

## 7. Integration and verification

- [x] 7.1 Sweep remaining specs, guides and AGENTS wording that names Backlog/Not Started as
  delivery stages so they use Committed and the discovery boundary; verify `npm run spec:validate`
  and `npm run scan` pass.
- [x] 7.2 Run the full code checks after all groups land — `npm run typecheck`, `npm run lint`,
  `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable` — and verify all pass.
- [x] 7.3 Run the build and browser checks — `npm run build`, `npm run size`, `npm run
  site:check`, `npm run docs:check` and `CI=1 npm run test:e2e` — and verify all pass.

## Workflow follow-up

- Archive the change once implementation and review are complete, merging the deltas into
  `openspec/specs/`.
- Re-verify the archived specs and update any remaining discovery-specific follow-up backlog.
