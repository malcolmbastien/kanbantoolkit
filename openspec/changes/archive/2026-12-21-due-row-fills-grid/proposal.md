# Proposal

## Why

- A three-column date row was tighter than the rest of the drawer and was the only place with
  three fields side by side.
- Leaving Due in the right column alone left an empty cell below Target start.

## What Changes

- Keep Target start and Target end side by side on their normal two-column row.
- Give Due a full-width row beneath: its label and explanatory line fill the left column, while
  its date and due/overdue chip occupy the right column directly beneath Target end.
- Stack that Due row on a phone like the other fields.

Out of scope: date values, pickers, the timeline, bulk triage, and the fields below.

## Capabilities

### Modified Capabilities

- `board-model`: the Due row fills both columns beneath the target window.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
