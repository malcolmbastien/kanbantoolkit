# Proposal

## Why

On a team board the initiatives flow is the team's own top band, but its heading is fixed as
"Initiatives workflow" while the cards flows beside it are named by the team. The team should be
able to call that band what it means in their vocabulary.

## What Changes

- On a **team** board, **Edit layout** lets the initiatives flow's header be renamed in place, like
  a cards flow. The name is saved with the board design and persists.
- A coordination board's initiatives flow keeps the standard heading and offers no rename control.
- Renaming never reorders or removes the initiatives flow, changes its typed sections, or moves
  any initiative.

## Capabilities

### Modified Capabilities

- `board-model`: a team board may name its initiatives flow.
