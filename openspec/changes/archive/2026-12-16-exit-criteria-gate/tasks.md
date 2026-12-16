# Tasks

## 1. Rule

- [x] 1.1 Add `exitCriteriaBlock` in `src/domain/exitCriteria.ts`.
- [x] 1.2 Refuse leaving a cell with unticked criteria in `moveCard` before WIP, with code `exit_criteria_open` and details `{ laneId, laneName, remaining }`.
- [x] 1.3 Announce the refusal in the store like `wip_blocked`, and refuse whole bulk moves and board handoffs when a card is blocked.

## 2. Surfaces and documents

- [x] 2.1 Update `/api/v1` route notes, MCP tool description, docs and `AGENTS.md`.
- [x] 2.2 Update the board-model spec and archive this change.
- [x] 2.3 Extend domain, store, accessibility, v1 and Playwright exit-criteria tests.

## 3. Checks

- [x] 3.1 Run typecheck, lint, tests, spec:validate, scan, portable, docs:check and build.
