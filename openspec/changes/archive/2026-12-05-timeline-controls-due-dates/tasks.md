# Tasks

## 1. Due dates

- [x] 1.1 Place a due-only item at its due date and carry a due offset beside a target window; verify `src/domain/timelineLayout.test.ts`.
- [x] 1.2 Draw the due marker on the row and name it in the frozen column; verify `e2e/timeline.spec.ts` sees the marker and the due text.
- [x] 1.3 Widen the axis to include a due date outside the target window, without changing the bar's target span; verify the due-date unit tests.

## 2. Controls and first reading

- [x] 2.1 Replace plus/minus with a segmented switch listing Compact, Normal and Wide and marking the selected step; verify `e2e/timeline.spec.ts` and the zoom URL.
- [x] 2.2 Center today on first load and add the Today action; verify the today marker is visible on arrival and returns after scrolling away.
- [x] 2.3 Keep the Today action unavailable when today is outside the axis; verify the disabled state.

## 3. Frozen column

- [x] 3.1 Show board, status, target/due dates, card type and progress; add below and undated counts to a top-level heading; verify the Program timeline e2e.
- [x] 3.2 Put the chevron outside the text flow so the heading is leftmost and descendants indent right; verify the heading's box is left of its first child.

## 4. Documentation and checks

- [x] 4.1 Update the Timeline guidance in `docs/using.md`; verify `npm run docs:check`.
- [x] 4.2 Archive the change so `openspec/specs/timeline/spec.md` is current; verify `npm run spec:validate`.
- [x] 4.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the Timeline e2e and axe specs.
