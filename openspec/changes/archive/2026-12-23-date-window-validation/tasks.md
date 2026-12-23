# Tasks

- [x] 1.1 Add `isIsoDay` and `targetWindowReversed` helpers in `src/domain/dates.ts`; verified by `src/domain/dates.test.ts`.
- [x] 1.2 Guard single and bulk date writes in `src/store.ts`; verified by `src/store.test.ts`.
- [x] 1.3 Show inline refusals and input min/max hints in the drawer, bulk bar and card menu; verified by the targeted `e2e/drawer.spec.ts`, `e2e/multi-select.spec.ts` and `e2e/card-menu.spec.ts` tests.
- [x] 1.4 Enforce real days and ordered target windows in `server/operations/items.ts` and `server/workspace/routes.ts`; verified by `server/v1.test.ts` and `server/workspace.test.ts`.
- [x] 1.5 Name the planned start when a due date precedes both target dates, sharing the reading with the timeline and health; verified by `src/domain/due.test.ts`, `src/domain/timelineLayout.test.ts` and `src/domain/health.test.ts`.
- [x] 1.6 Update `AGENTS.md`, the user/reading guides, warnings and API docs, and run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check` and `npm run smoke:node`.
