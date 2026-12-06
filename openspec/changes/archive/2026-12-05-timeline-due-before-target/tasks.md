# Tasks

## 1. Reading

- [x] 1.1 Compare the due date with the target end (or the only target date) in `barOf` and carry `dueBeforeTarget`; verify `src/domain/timelineLayout.test.ts`.
- [x] 1.2 Style the due marker with the warning treatment and add **due before target** to the frozen row; verify the Program timeline e2e.
- [x] 1.3 Keep a due date on or after the target end and a due-only item ordinary; verify the unit and e2e assertions.

## 2. Documentation and checks

- [x] 2.1 Document the reading in `docs/using.md`; verify `npm run docs:check`.
- [x] 2.2 Archive the change so `openspec/specs/timeline/spec.md` is current; verify `npm run spec:validate`.
- [x] 2.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the Timeline e2e and axe specs.
