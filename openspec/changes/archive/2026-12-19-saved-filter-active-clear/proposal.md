# Proposal

## Why

An active saved filter in the Card filters drawer was marked only by bold indigo text, while the
only control on that row was an X that forgot the saved filter at once. It was easy to read the X
as "turn this filter off" and delete a saved filter by accident, and hard to tell that the row was
the active one.

## What Changes

- The saved filter row matching the current filters gets a highlighted surface, a check mark and an
  **Active** label. It offers a **Clear** control that deactivates the filter without deleting the
  saved entry.
- The filter summary at the top of the drawer offers **Clear filters** whenever any filter is
  active.
- Deleting a saved filter uses a trash control labelled for deleting the saved filter, asks for
  confirmation, and leaves the active filters unchanged.

## Capabilities

### Modified Capabilities

- `board-model`: active saved filters are clearly marked, can be cleared without deletion, and have
  a separate confirmed delete action.

## Impact

- `src/components/FilterPanel.tsx`
- `e2e/filters.spec.ts`
- `docs/using.md`, `AGENTS.md`
