# Tasks

## 1. One word

- [x] 1.1 Rename the initiative's stale reason to `Stale Nd`; verify `src/domain/health.test.ts`.
- [x] 1.2 Keep the attention tile/signal on **Stale** and update the guides; verify `npm run docs:check`.

## 2. One list on a coordination board

- [x] 2.1 Filter the Initiatives table by the selected attention signal when the attention population is initiatives; verify `e2e/dashboard.spec.ts`.
- [x] 2.2 Render the band above that table and omit the duplicate review table; verify the program dashboard e2e.
- [x] 2.3 Keep the team board's separate card review list and its All issues wording; verify the existing attention e2e.

## 3. Documentation and checks

- [x] 3.1 Update `docs/warnings.md`; verify `npm run docs:check`.
- [x] 3.2 Archive the change so `openspec/specs/dashboard-health/spec.md` is current; verify `npm run spec:validate`.
- [x] 3.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the dashboard e2e.
