# Proposal

## Why

Deleting a saved filter that is currently active leaves its filters applied as an unnamed set, so
the drawer or Search view stays narrowed after the saved set is gone. Deleting the active saved
set should clear the active filters it stood for, while deleting any other saved filter should
leave the current reading alone.

## What Changes

- Deleting the active saved filter clears the active filters in the Card filters drawer and in the
  board Search view; Search also clears its query and stage narrowing.
- Deleting an inactive saved filter leaves the active filters, Search query and stage unchanged.
- The delete confirmation says whether confirming will clear the active filters.
- Deleting a saved filter stays a trash control behind confirmation in both surfaces.

Out of scope: saved-filter storage, matching rules, and the **Clear filters** control.

## Capabilities

### Modified Capabilities

- `board-model`: deleting the active saved filter clears active filters; deleting an inactive one
  leaves them unchanged.
- `search`: deleting the active saved filter in Search clears active filters, stage and query.
