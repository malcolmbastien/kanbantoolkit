# Tasks

## 1. Dashboard

- [x] 1.1 Gate the Time in column reading on the board's type, not on an empty cards flow; verify `e2e/dashboard.spec.ts`.
- [x] 1.2 Show the where-the-cards-live note on program and portfolio dashboards; verify the program/portfolio e2e.
- [x] 1.3 Keep the team board's columns, including real zeroes.

## 2. Documentation and checks

- [x] 2.1 Document the coordination note in `docs/board-types.md`; verify `npm run docs:check`.
- [x] 2.2 Archive the change so `openspec/specs/dashboard-health/spec.md` is current; verify `npm run spec:validate`.
- [x] 2.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the dashboard e2e.
