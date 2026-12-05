# Tasks

## 1. Domain

- [x] 1.1 Build Program swimlanes from the board's placed initiatives: top-level roots, non-archived descendants, depth-first order, board names and item kinds; verify `src/domain/programTimeline.test.ts`.
- [x] 1.2 Add grouped layout to `timelineLayout`: header rows, dated descendant rows, collapsed groups, undated counts and wholly undated groups in the tray; verify `src/domain/timelineLayout.test.ts`.
- [x] 1.3 Keep the flat layout unchanged for Team and Portfolio boards; verify the existing tests.

## 2. Surface

- [x] 2.1 Render Program swimlanes in `TimelineView`: collapse control, indented child rows, board names, group counts and the same axis, bars, people, edge hints and unscheduled tray; verify `e2e/timeline.spec.ts`.
- [x] 2.2 Keep opening a row read-only and opening the item panel; verify no date write and the item panel opens.
- [x] 2.3 Check the grouped timeline's accessibility: named collapse controls, `aria-expanded`, contrast and keyboard reach; verify the axe scan on a Program timeline.

## 3. Documentation and checks

- [x] 3.1 Document the Program timeline reading in `docs/using.md` and `docs/board-types.md`; verify `npm run docs:check`.
- [x] 3.2 Archive the OpenSpec change so `openspec/specs/timeline/spec.md` is current; verify `npm run spec:validate`.
- [x] 3.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the Timeline e2e spec.
