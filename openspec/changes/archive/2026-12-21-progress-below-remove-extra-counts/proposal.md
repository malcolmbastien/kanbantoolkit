# Proposal

## Why

- **Progress below** repeated facts the progress bar and its stage counts already show: an
  extra “N items below it” line and a Waiting/Working/Finished text line beneath the counts.
- The progress section should present the bar and its detailed counts without restating them.

## What Changes

- Remove the separate item-count line from **Progress below**.
- Remove the grouped Waiting/Working/Finished line and its unused derived fields.
- Keep the percentage, done-of-total count, four stage counts and stacked progress bar.
- Keep the section free of risk chips and child-list filters; **Breaks down into** and **Planned
  dates** stay in order.

Out of scope: card-face progress readings, dashboard health, rollup numbers and children.

## Capabilities

### Modified Capabilities

- `board-model`: the drawer hierarchy keeps its progress counts without a separate item-count line.
- `initiative-hierarchy`: Progress below shows only percentage, done-of-total, stage counts and bar.

## Impact

- `src/components/ItemPanel.tsx`, `src/components/item-panel/parts.tsx`
- `src/domain/initiativeHierarchy.ts`, `src/domain/initiativeHierarchy.test.ts`
- `e2e/hierarchy.spec.ts`, `e2e/initiative.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
