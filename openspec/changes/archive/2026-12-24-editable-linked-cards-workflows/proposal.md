# Proposal

## Why

Program boards now link team cards workflows so management can read day-to-day work across teams.
Those linked cards bands were read-only, forcing people back to the team board to move or add a card
or adjust a lane. Making the linked cards workflow editable in place lets people organize and manage
the work from the Program board while keeping the workflow owned by its team board.

## What Changes

- Linked cards workflows stay interactive on Program boards: cards can open, edit, be added and be
  moved or reordered, with the owning board's WIP policy and exit criteria applied.
- Card menus, card drawers, duplicates and bulk actions opened from a linked cards band use the
  owning team board as their context.
- In **Edit layout** a linked cards workflow offers its appearance picker and lane design controls,
  and saving updates the owning board's workflow.
- Linked initiatives workflow bands remain read-only summaries.

Out of scope: editing linked initiatives flows, changing ownership of linked work, or allowing a
linked cards workflow to move to another board.

## Capabilities

### Modified Capabilities

- `board-model`: linked cards workflow bands are editable; cards and workflow design behave as on
  the owning board.
