# Proposal

## Why

Saved filters can be created in the Card filters side drawer, but the board Search view does not
offer them. A person who has named a useful filter set has to leave Search, open the drawer or
remember the choices manually.

## What Changes

- Show the same board and shared saved filters in the Search view's filter block, using the same
  apply, active marker, delete confirmation and naming/save controls as the drawer.
- Applying a saved filter in Search sets the same Card filters and immediately narrows the result
  set; **Clear filters** deactivates it without deleting the saved entry.
- Share one saved-filters section component between the drawer and Search so wording, markers,
  confirmation and data hooks cannot drift.

Out of scope: changing what a saved filter stores, making saved filters workspace-wide/server-side,
or including the Search query in a saved filter.

## Capabilities

### Modified Capabilities

- `search`: the board Search view offers the board's saved filters above its filter fields.
