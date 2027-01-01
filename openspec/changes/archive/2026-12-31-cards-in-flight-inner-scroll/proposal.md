# Proposal

## Why

Expanding **View all** in Cards in flight grew the grid row and stretched the adjacent WIP and age
chart. The expanded list must stay inside the five-row card so the paired reading does not move.

## What Changes

- Keep the expanded Cards in flight list at its measured five-row height, scrolling inside the list.
- Confirm in a browser test that expanding the list leaves both paired panels the same height and
  position.

## Capabilities

### Modified Capabilities

- `metrics`: revealing all in-flight cards scrolls within the list instead of changing the paired
  panel layout.

## Impact

- `src/components/metrics/WorkInProgressCharts.tsx`, `e2e/metrics.spec.ts`, docs.
