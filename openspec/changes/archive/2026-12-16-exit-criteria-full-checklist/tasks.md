# Tasks

## 1. Full checklist

- [x] 1.1 Add `CriterionState` and `criteriaStates(item, lane)` to `src/domain/exitCriteria.ts`.
- [x] 1.2 Carry criteria items in the card summary from `LaneBox` and compare them in the card memo.
- [x] 1.3 Add `ExitCriteriaChecklist` to `src/components/CardParts.tsx`, rendered below the Full card footer; rows toggle directly and disable when locked/read-only.
- [x] 1.4 Remove the chip from the Full footer while keeping Summary's chip, Compact's compact chip and Mini's marker.

## 2. Tests and documents

- [x] 2.1 Unit tests for `criteriaStates`, memo comparison, Full checklist markup/order and the unchanged levels.
- [x] 2.2 Update the Playwright exit-criteria test to tick from the card face and assert no drawer opens; cover all detail levels.
- [x] 2.3 Update `docs/{reading-a-board,using,data-model-v2}.md`, `AGENTS.md` and the board-model spec; archive this change.

## 3. Checks

- [x] 3.1 Run typecheck, lint, tests, spec:validate, scan, portable, docs:check, build and the exit-criteria Playwright spec.
