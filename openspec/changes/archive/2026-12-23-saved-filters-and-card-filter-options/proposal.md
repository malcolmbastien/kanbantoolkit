# Proposal

## Why

Saved filters are only reachable by opening the full Card filters drawer, so switching between
named views costs several clicks. The drawer also hides cards from filters until matching work
already exists, because choices with zero current matches are dimmed out; that makes it impossible
to save a filter for a priority, type, tag, status, person or date the board is about to use. And
the drawer has no way to filter by when a card was created.

## What Changes

- Add a **Saved filters** control beside **Filters** in the team board secondary bar when the
  board has applicable saved filters; its menu applies presets and opens the drawer for management.
- Keep every defined card-filter choice selectable even when no current card matches it, and list
  the workspace's people for assignment filtering.
- Add a **Date created** filter with Any time, 7+ days old, 14+ days old and 30+ days old options,
  using the card's creation stamp; expose the same Choice in board Search, saved filters and the
  `?filters=created:<days>` token.

Out of scope: changing saved-filter storage or sharing across devices, adding relative presets
beyond the existing day buckets, changing due-date/target semantics, and deleting/editing saved
filters from the quick menu.

## Capabilities

### Modified Capabilities

- `board-model`: saved filters have quick access from the secondary bar, card filter choices stay
  selectable before matching work exists, and cards can be filtered by date created.

## Impact

- `src/domain/dates.ts`, `src/domain/filters.ts`
- `src/components/FilterPanel.tsx`, `src/components/SavedFiltersMenu.tsx`,
  `src/components/BoardView.tsx`, `src/components/BoardSearchView.tsx`
- `AGENTS.md`, `docs/using.md`, `docs/reading-a-board.md`
