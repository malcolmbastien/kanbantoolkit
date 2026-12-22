# Proposal

## Why

- A single **Target dates** label over two date inputs left a reader guessing which side was the
  start and which the finish.

## What Changes

- Replace the one **Target dates** field with named **Target start** and **Target end** fields
  side by side on the same grid row, start on the left and end on the right.
- Keep **Due** in the right column directly beneath **Target end**, with its due-soon or overdue
  chip in that column.

Out of scope: date values, date pickers, the timeline, and bulk triage labels.

## Capabilities

### Modified Capabilities

- `board-model`: Overview names Target start and Target end on their own fields.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
