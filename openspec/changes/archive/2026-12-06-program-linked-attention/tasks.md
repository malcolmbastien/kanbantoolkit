# Tasks

## 1. Linked attention

- [x] 1.1 Add `linkedBoardAttention` and its `linked` population, reading the active linked boards' initiatives and excluding the program's own; verify `src/domain/attention.test.ts`.
- [x] 1.2 Keep `boardAttention` as the board's own reading for the workspace card and API; verify the existing attention tests.
- [x] 1.3 Carry the linked board on each row and open that board from the dashboard; verify the program dashboard e2e.

## 2. Dashboard

- [x] 2.1 Use linked attention for a program board, keep the portfolio filter and the team card list; verify `e2e/dashboard.spec.ts`.
- [x] 2.2 Name the linked board on each row and label the band **All linked**; verify the e2e.
- [x] 2.3 Make the Initiatives subtitle say the program's tracked work; verify the e2e.

## 3. Documentation and checks

- [x] 3.1 Update `docs/warnings.md` and `docs/board-types.md`; verify `npm run docs:check`.
- [x] 3.2 Archive the change so `openspec/specs/dashboard-health/spec.md` is current; verify `npm run spec:validate`.
- [x] 3.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the dashboard e2e.
