# Tasks

## 1. All warnings

- [x] 1.1 Rename the coordination-band All tile to **All warnings**, count the initiatives with a signal, and filter to any warning when selected; verify `e2e/dashboard.spec.ts`.
- [x] 1.2 Keep the default table showing every initiative, and return to it when the tile is toggled off or Clear filter is used.
- [x] 1.3 Keep the team board's **All issues** default and its separate card list.

## 2. Documentation and checks

- [x] 2.1 Update `docs/warnings.md`; verify `npm run docs:check`.
- [x] 2.2 Archive the change so `openspec/specs/dashboard-health/spec.md` is current; verify `npm run spec:validate`.
- [x] 2.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the dashboard e2e.
