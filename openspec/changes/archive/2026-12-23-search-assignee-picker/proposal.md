# Proposal

## Why

The board Search view's **Person** filter is a native select listing every workspace person. On an
instance with a large directory it is difficult to scan and inconsistent with the Card filters
drawer, which already uses a searchable picker with removable chips and **Unassigned**.

## What Changes

- Replace the Search view's native Person select with the searchable `PersonPicker`, removable
  selected-person chips and an **Unassigned** checkbox, matching the Card filters drawer.
- Cap the picker's first page and ask for typing to narrow the rest; choosing a person closes the
  list so **Unassigned** stays reachable.
- Keep the seven filter fields on one equal-width row; the Person field occupies the same cell
  width as the selects while growing vertically for chips.
- Keep filter semantics unchanged: people and **Unassigned** compose as a union, chips remove
  people individually, and **Clear filters** clears everything.

Out of scope: filter model changes, saved-filter changes, the Card filters drawer, or any other
Search field.

## Capabilities

### Modified Capabilities

- `search`: the board Search view's person filter uses a searchable picker with removable chips,
  **Unassigned** and capped results; the filter block now names seven aligned fields.
