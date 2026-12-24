# Proposal

## Why

Saved filters are quick ways back into a useful slice of work, but the list gives no sense of how
much each one contains. Showing each saved filter's matching count makes the list scannable and
shows immediately when a saved filter has become empty.

## What Changes

- Add a matching count to every saved-filter row in the Card filters drawer and the board Search
  view's saved-filters list.
- Each count reflects what that saved filter itself matches on the active board — text filters and
  property filters included — independent of the currently active filters, query or stage.
- Show `0` when nothing matches, and update counts when the board's work or a saved filter changes.

Out of scope: changing saved-filter storage or applying/updating/deleting behavior.

## Capabilities

### Modified Capabilities

- `board-model`: saved-filter rows in the Card filters drawer show matching card counts.
- `search`: saved-filter rows in the board Search view show matching live-item counts.
