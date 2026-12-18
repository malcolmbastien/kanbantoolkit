# Proposal

## Why

Today's My work section opened its four signal tiles with no explicit way back to every assigned
issue once one narrowed the table. The board dashboard's Needs attention section opens with an
**All issues** tile that is the default and the way back from a filter; My work should follow the
same pattern.

## What Changes

- Add an **All issues** tile at the start of the My work signal row, counting every open assigned
  issue and pressed when no signal filter is active.
- Choosing it clears an active signal filter and restores the full open-work table; choosing a
  signal narrows as before.
- On narrow screens All issues spans the first row, followed by the four signal tiles.

## Capabilities

### Modified Capabilities

- `workspace-today`: My work signal row leads with an All issues tile that is the default and the
  way back from a filter.

## Impact

- `src/components/TodayView.tsx`
- `e2e/today.spec.ts`, `docs/using.md`
- `openspec/specs/workspace-today/spec.md`
