# Tasks

## 1. Dashboard

- [x] 1.1 Remove the child card pips from the initiative column, keeping the child initiative count; verify `e2e/dashboard.spec.ts`.
- [x] 1.2 Name the referenced cards in a health reason's explanation; verify the dashboard health row.

## 2. Card panel

- [x] 2.1 Find the parent initiative flags that name an open card and show them under **From the parent initiative**; verify the parent warning e2e.
- [x] 2.2 Link the parent name back to the initiative and skip a rule the card already carries; verify the unit/e2e reading.

## 3. Documentation and checks

- [x] 3.1 Document the dashboard reading in `docs/warnings.md`; verify `npm run docs:check`.
- [x] 3.2 Archive the change so `openspec/specs/dashboard-health/spec.md` is current; verify `npm run spec:validate`.
- [x] 3.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the dashboard e2e.
