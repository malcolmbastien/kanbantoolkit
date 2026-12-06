# Tasks

## 1. Axis span

- [x] 1.1 Start the axis on the earliest dated item and end it on the latest; verify `src/domain/timelineLayout.test.ts`.
- [x] 1.2 Clip the first and last month bands to the span so the headers and ticks agree; verify the month and day unit tests.
- [x] 1.3 Keep the empty-board axis on the current month; verify the empty-board tests.

## 2. Edge milestone

- [x] 2.1 Move a milestone's label and people to the left of the marker near the axis end; verify the b-delivery timeline in `e2e/timeline.spec.ts`.
- [x] 2.2 Keep the marker on its own day when the label flips; verify the milestone remains at the latest day.

## 3. Documentation and checks

- [x] 3.1 Document the work-span axis in `docs/using.md`; verify `npm run docs:check`.
- [x] 3.2 Archive the change so `openspec/specs/timeline/spec.md` is current; verify `npm run spec:validate`.
- [x] 3.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the Timeline e2e and axe specs.
