# Tasks

- [x] 1. Add `compact` between `mini` and `summary` in `src/domain/boardDetail.ts` with its label and hint. Verified by `boardDetail.test.ts`: order, `nextDetail` wrapping, unknown value falls back to Full.
- [x] 2. Draw the Compact face in `src/components/Card.tsx` (row, type edge, one-line title, blocked/warning marker, due chip, first assignee, hover reading, accessible name). Verified by `Card.test.ts` and an e2e that the row is under 36 px high.
- [x] 3. Make cells and the initiative columns treat Compact as a list: `LaneBox`, `BoardSummary`, `BoardCanvas`. Verified by an e2e that a drop at Compact lands at the shown place.
- [x] 4. Give empty initiatives cells their floor back at Compact in `BoardSummary`. Verified by an e2e comparing cell heights at Summary and Compact.
- [x] 5. Draw boundary cards at Compact in `BoundaryWorkflow`. Verified by an e2e on a board with a dependency from another board.
- [x] 6. Show the fourth level in `DetailDial` with arrow-key navigation. Verified by the dial e2e (four radios, Compact reachable, design mode forces Full).
- [x] 7. Update the user guide where the dial is described. Verified by `npm run docs:check`.
- [x] 8. Run `npm run typecheck`, `lint`, `test`, `spec:validate`, `scan`, `portable`, `build` and the e2e suite; archive the change. Verified by all passing against baseline.
