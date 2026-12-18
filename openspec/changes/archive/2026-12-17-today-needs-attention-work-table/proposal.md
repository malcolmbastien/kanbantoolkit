# Proposal

## Why

The board Dashboard's **Needs attention** section gives a compact set of signal tiles over one
review table. Today displayed its assigned work as a simple list with a separate pulse strip, so
the work did not read with the same rhythm or carry the same row facts.

## What Changes

- Render My work as a Needs-attention-style section: a four-signal tile grid (**Open cards**,
  **Due this week**, **Overdue**, **Blocked**), an **Items to review** summary strip, and a dense
  table.
- Table columns: Item (type, title, board), Priority, Status (the lane with its stage colour),
  Start, Due, Signals, and Open. Signals are only **Blocked**, **Overdue** and **Due this week**.
- Keep the Upcoming / Overdue / Completed tabs above the tiles and keep them visible while a
  signal narrows the table.

## Capabilities

### Modified Capabilities

- `workspace-today`: My work uses the Needs attention tile-and-table pattern with the same four
  signals and no additional warnings.

## Impact

- `src/components/TodayView.tsx`, Today E2E tests, docs and the workspace-today spec.
