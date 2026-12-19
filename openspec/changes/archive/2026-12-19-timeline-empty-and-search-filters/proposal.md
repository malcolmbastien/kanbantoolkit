# Proposal

## Why

Two visual problems from using the app:

- On a timeline where initiatives exist but none has a date, the empty message is an in-flow layer
  beneath the absolutely positioned day grid, so the weekend columns and hairlines paint over the
  words and break them up.
- On the board Search view, the six filter fields, Stage pills and signal toggles share one loose
  wrapping row. Stage gets squeezed after the fields and the signals drop onto an unlabelled
  second row, with the active count and Clear filters drifting at the far right.

## What Changes

- Paint the timeline's empty message above the day grid and weekend columns so it reads whole.
- Organise the search filters into a labelled block: a header with the active count and **Clear
  filters**, six equal aligned fields on a responsive grid, then separate labelled **Stage** and
  **Signals** rows.
- Keep the phone behaviour: filters stay folded behind the **Filters** toggle.

## Capabilities

### Modified Capabilities

- `timeline`: the empty-timeline message is painted above the chart's day and weekend layers.
- `search`: the board Search view groups its filter fields and stage/signal controls.

## Impact

- `src/components/TimelineView.tsx`, `src/components/BoardSearchView.tsx`
- `e2e/timeline.spec.ts`, `e2e/board-search.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, and the Search guide screenshot
