# Tasks

## 1. Notice state and UI

- [x] 1.1 Add view-only `MoveBlocked` state and `dismissMoveBlocked`; record it on single, bulk and board-handoff exit-criteria refusals with unticked criteria texts.
- [x] 1.2 Clear it on criterion tick, card open, board/view change, successful move and dismissal.
- [x] 1.3 Add `MoveBlockedNotice` in `App`: amber visible notice, unticked criteria list, **Review exit criteria**, Dismiss and X; lift above the bulk bar while selecting.

## 2. Tests and documents

- [x] 2.1 Store tests for single/bulk notices and clearing; Playwright asserts the visible notice and Review action.
- [x] 2.2 Update `docs/{using,reading-a-board,data-model-v2}.md`, `AGENTS.md` and the board-model spec; archive this change.

## 3. Checks

- [x] 3.1 Run typecheck, lint, tests, spec:validate, scan, portable, docs:check, build and the exit-criteria Playwright spec.
