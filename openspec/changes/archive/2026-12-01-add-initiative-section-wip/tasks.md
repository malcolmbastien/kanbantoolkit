# Tasks

## 1. Warning

- [x] 1.1 Compute an initiatives section's load from its initiatives' derived rollups and add the limit state; verify `src/domain/board.test.ts`, `src/domain/derive.test.ts` and the section in `BoardSummary` agree.
- [x] 1.2 Render the at-limit and over-limit treatment on the section, using the existing WIP language; verify `e2e/wip.spec.ts` shows both states.
- [x] 1.3 Keep the limit warning-only by leaving `moveCard` and cards-flow enforcement unchanged; verify a card still moves when it takes an initiative over the section limit.

## 2. Scope and documentation

- [x] 2.1 Keep the reading on the board's own initiatives flow, not on bands or objective groups; verify the WIP field is absent from cells and strategy-map groups.
- [x] 2.2 Document the behaviour in `docs/warnings.md`, `docs/reading-a-board.md` and `AGENTS.md`; verify `npm run docs:check`.
- [x] 2.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check` and `npm run smoke:node`.
