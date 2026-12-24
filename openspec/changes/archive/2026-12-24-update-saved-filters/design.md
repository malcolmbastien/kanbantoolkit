# Design

Add `updateSavedFilter(id, text?)` to the store alongside `saveFilter`. It copies the current
filters with the same snapshot helper (trimmed text, copied arrays, `text` override when supplied),
refuses an empty/unnamed set, and replaces only the matching saved filter's `filters`, preserving
`id`, `name` and `boardId`.

`SavedFiltersSection` gains `canUpdate` and `onUpdate(id)` props. Each row gets a small icon
button with `aria-label="Update saved filter <name>"` and title `Replace “<name>” with the current
filters`, disabled when no filter is active.

Both surfaces pass their effective active state: the drawer uses `hasActiveFilters(filters)`;
Search uses `hasActiveFilters({ ...filters, text: query.trim() || undefined })` and calls
`updateSavedFilter(id, query.trim())`.
