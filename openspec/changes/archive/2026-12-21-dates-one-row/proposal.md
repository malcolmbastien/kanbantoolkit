# Proposal

## Why

- Putting Due in the right column below Target end left an empty cell beneath Target start, so the
  dates section read as a two-column grid with a hole in it.

## What Changes

- Place Target start, Target end and Due in one compact three-column row, in that order, each
  with its own label above its date. Due's due-soon or overdue chip stays directly beneath Due in
  the same column.
- Stack the three date fields full width on a phone so date values are not clipped.
- Keep External link and the remaining Overview fields below unchanged.

Out of scope: date values, pickers, the timeline, bulk triage, and phone field ordering.

## Capabilities

### Modified Capabilities

- `board-model`: Overview presents the target window and Due in one row, stacking on a phone.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
