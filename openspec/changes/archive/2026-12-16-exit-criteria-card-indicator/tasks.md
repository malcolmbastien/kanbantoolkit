# Tasks

## 1. Indicator

- [x] 1.1 Add `CriteriaProgress` and `criteriaProgress(item, lane)` to `src/domain/exitCriteria.ts`.
- [x] 1.2 Add `ExitCriteriaChip` and `exitCriteriaLabel` to `src/components/CardParts.tsx` (amber while open, emerald when complete).
- [x] 1.3 Pass `exitCriteria` in the card summary from `LaneBox` only when the cell lists criteria.
- [x] 1.4 Draw the indicator at Full (footer), Summary (footer band), Compact (compact chip) and Mini (marker with hover/accessible reading); compare it in the card memo.

## 2. Tests and documents

- [x] 2.1 Unit tests for progress, card memo and the four detail levels; Playwright coverage of the live chip across levels.
- [x] 2.2 Update `docs/{reading-a-board,using,data-model-v2}.md` and `AGENTS.md`.
- [x] 2.3 Merge the board-model and card-alerts deltas into the capability specs and archive this change.

## 3. Checks

- [x] 3.1 Run typecheck, lint, tests, spec:validate, scan, portable, docs:check, build and the exit-criteria Playwright spec.
