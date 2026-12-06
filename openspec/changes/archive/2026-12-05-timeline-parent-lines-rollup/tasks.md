# Tasks

## 1. Child windows

- [x] 1.1 Compute each item’s child window from its dated descendants, including due dates and excluding archived branches; verify `src/domain/timelineWindows.test.ts`.
- [x] 1.2 Fall back to the child window when an initiative has no own dates, and mark the bar derived; verify `src/domain/timelineLayout.test.ts`.
- [x] 1.3 Keep an own-date bar and carry the child window beside it; verify the layout unit tests.

## 2. Surface

- [x] 2.1 Draw tree guides from the next row’s depth, stopping at the last descendant; verify the Program timeline e2e.
- [x] 2.2 Draw the child window as a dashed range and a derived bar as dashed with **rolled up from children**; verify the e2e and the visual pass.
- [x] 2.3 Keep the row’s own dates, status and progress readable; verify the timeline and axe e2e.

## 3. Documentation and checks

- [x] 3.1 Document the guides and child window in `docs/using.md` and `docs/board-types.md`; verify `npm run docs:check`.
- [x] 3.2 Archive the change so `openspec/specs/timeline/spec.md` is current; verify `npm run spec:validate`.
- [x] 3.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the Timeline e2e and axe specs.
