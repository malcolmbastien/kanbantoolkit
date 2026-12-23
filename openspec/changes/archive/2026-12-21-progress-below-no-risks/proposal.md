# Proposal

## Why

- **Progress below** repeated the initiative's risks as a row of warning chips and used them to
  filter the direct children, duplicating the drawer's warning summary and making the progress
  section carry a second job.

## What Changes

- Make **Progress below** only the detailed view of the progress bar: percentage, item and stage
  counts, the bar and the Waiting/Working/Finished split.
- Remove its risk chips and child-list filter; **Breaks down into** always lists every direct child
  in stage order.
- Remove the unused risk flags from the hierarchy reading; risks remain in the drawer's warning
  summary and on the cards and dashboard.

Out of scope: warning rules and chips, card faces, dashboard Health, the progress values and the
planned/actual dates.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: Progress below is progress only and Breaks down into is never filtered.

## Impact

- `src/components/ItemPanel.tsx`, `src/domain/initiativeHierarchy.ts`
- `src/domain/initiativeHierarchy.test.ts`
- `e2e/hierarchy.spec.ts`, `e2e/initiative.spec.ts`, `e2e/a11y.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
