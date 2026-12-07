# Tasks

## 1. Linked work

- [x] 1.1 Summarise each active linked board's initiatives by derived status, open count and attention count; verify `e2e/dashboard.spec.ts`.
- [x] 1.2 Make each summary card open the linked board.
- [x] 1.3 Replace the old coordination note with the summary on program boards, and remove it from portfolio boards.

## 2. Kind

- [x] 2.1 Show the board-owned Kind in the tracked Initiatives table and the linked Needs attention list; drop the generic Initiative type badge.
- [x] 2.2 Draw no Kind badge when none is set; verify the empty-kind program and the Workstream linked case.

## 3. Documentation and checks

- [x] 3.1 Update `docs/board-types.md` and `docs/warnings.md`; verify `npm run docs:check`.
- [x] 3.2 Archive the change so `openspec/specs/dashboard-health/spec.md` is current; verify `npm run spec:validate`.
- [x] 3.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the dashboard e2e.
