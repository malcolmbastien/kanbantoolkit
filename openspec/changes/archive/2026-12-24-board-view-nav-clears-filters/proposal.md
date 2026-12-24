# Proposal

## Why

The Board view and the Search view shared live card filter state, so filters set in one section
appeared in the other, and returning to a section could bring old filters back. Each top-nav
section of a board should open as a fresh reading with its own filters cleared on navigation.

## What Changes

- Clear all active card filters and the Search query whenever a person switches between a board's
  top-nav views, in both directions and between any other board sections.
- Clear active filters and the Search query when switching boards.
- Keep the global finder's **Search this board** action opening Search with its explicit words,
  but with card filters cleared.
- Remove the old behavior where a board Text filter or finder words followed into the Search tab.

Out of scope: saved filters and their stored definitions, card data or URL deep links that name
filters explicitly.

## Capabilities

### Modified Capabilities

- `search`: navigating between board top-nav views clears active card filters and the Search query.
