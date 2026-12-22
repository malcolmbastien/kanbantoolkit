# Proposal

## Why

- The drawer put the Due field in the left column directly under the target start date, although
  the promise is more closely associated with the planned finish.
- The overdue warning chip followed the Due field, so moving the field has to move the chip too.

## What Changes

- Keep the Target dates field spanning the row with target start on the left and target end on
  the right.
- Place the Due field in the right column beneath the target end date, filling that column, with
  its due-soon or overdue chip directly beneath it in the same column.
- Leave the External link and the fields below unchanged.

Out of scope: date values, due-date derivation, warnings, the timeline and bulk triage controls.

## Capabilities

### Modified Capabilities

- `board-model`: the drawer's Due field sits in the right column beneath the target end date.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
