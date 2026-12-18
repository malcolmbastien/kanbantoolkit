# Proposal

## Why

Today should be the person's own daily reading, not a second workspace dashboard. The Deadlines
and Boards needing attention panels surfaced work the person was neither assigned to nor watching,
and the pulse counted every open card in the workspace.

## What Changes

- Remove the **Deadlines** and **Boards needing attention** panels from Today.
- Scope Today's pulse to cards the current person is assigned to or watching. Counts still exclude
  archived and completed work and count each item once across boards.
- Keep **My work**, **Watched updates**, **Recent boards**, and the workspace status counts for
  that personal tracked set.

## Capabilities

### Modified Capabilities

- `workspace-today`: Today reads only the person's assigned or watched work.

## Impact

- `src/domain/today.ts`, `src/components/TodayView.tsx`, tests, docs and the workspace-today spec.
