# Design

Move `SavedSection` out of `FilterPanel.tsx` into `SavedFiltersSection.tsx` with the existing
markup, wording, `data-saved-filter` hooks, active check/`Active` label, delete button, and name +
Save row. Its props stay presentation-only (`saved`, `activeId`, `onApply`, `onRemove`, `name`,
`onName`, `onSave`, `canSave`).

Both surfaces pass the same store wiring:

- `savedFilters = useStore((s) => s.savedFilters)` filtered with `savedFiltersForBoard(savedFilters, boardId)`;
- `activeId` from `presets.find((s) => sameFilters(s.filters, filters))?.id` when filters are active;
- `applySavedFilter`, `removeSavedFilter` behind `askConfirm`, `saveFilter`.

In `BoardSearchView`, render the shared section in the filter block above the seven-field grid.
Applying a filter changes the shared `filters` store slice, so the existing search memo and page
reset react automatically. Deleting uses the same store confirmation and leaves active filters
alone. The Search query and the search-only Stage control are not part of a saved filter.
