# Proposal

## Why

- Today's header, My work heading and empty watched sections repeated explanatory copy beside
  information that was already visible, adding noise to a daily reading.

## What Changes

- The Today header shows only the date, without the "assigned and watched work in one reading"
  tagline.
- The My work heading keeps only "Your assigned work across boards."; the default summary reads
  "All issues · N items" without "by planned start".
- The empty Watched cards and Watched updates sections say only how to add a watch, with no
  trailing explanation about what will appear.
- Recent boards and all rows, counts and interactions are unchanged.

Out of scope: Board Workspace, dashboards, counts, ordering and watched-data behavior.

## Capabilities

### Modified Capabilities

- `workspace-today`: Today's header and helper labels stay concise.

## Impact

- `src/components/TodayView.tsx`
- `e2e/today.spec.ts`
