# Proposal

## Why

- The Recent boards panel could show a count beside its heading and a “+N more recent” row for
  stored visits beyond the six boards displayed, adding noise without giving access to the rest.

## What Changes

- Show at most six recent boards on Today, newest first, in the panel's compact grid.
- Remove the count pill beside the **Recent boards** heading and the “+N more recent” row.
- Keep the empty-state explanation and each row opening its board; stored visit history can keep
  older entries behind the six displayed.

Out of scope: Workspace Home, board opening history, Favourites and the watched panels' counts.

## Capabilities

### Modified Capabilities

- `workspace-today`: Recent boards shows six boards with no count or more row.

## Impact

- `src/components/TodayView.tsx`
- `e2e/today.spec.ts`
- `docs/using.md`
