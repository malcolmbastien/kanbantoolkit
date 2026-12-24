# Proposal

## Why

Saved filters can only be created or deleted. After applying a saved filter and adjusting its
property filters or text, saving again makes a second preset; there is no way to replace the
existing saved set with the changed one.

## What Changes

- Add an **Update saved filter** control to each saved-filter row, shared by the Card filters
  drawer and the board Search view's Saved filters menu.
- Updating overwrites that saved filter's stored property filters and text with the current active
  filters (Search uses its query as text), keeping its name, id and board scope; it is disabled
  when no filter is active.
- The row then matches the active filters and shows its active marker immediately.

Out of scope: renaming saved filters, changing storage shape or shared board scope.

## Capabilities

### Modified Capabilities

- `board-model`: a saved filter can be updated in place with the current filters.
