# Proposal

## Why

- A workflow header used the body step only a pixel above the uppercase top-level column names,
  so it read as equal to or smaller than them instead of leading the flow.

## What Changes

- Set workflow header names at the title type step, clearly above the meta top-level columns,
  and use the same step in the inline rename field so editing does not resize the name.
- Keep top-level column names at meta capitals and sub-column names at micro.

Out of scope: column names, counts, descriptions, header height and row behaviour.

## Capabilities

### Modified Capabilities

- `board-model`: workflow headers use the title type step above top-level columns.

## Impact

- `src/components/WorkflowHeader.tsx`, `src/components/BoardView.tsx`
- `e2e/design.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
