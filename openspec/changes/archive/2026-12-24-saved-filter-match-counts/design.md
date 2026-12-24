# Design

`SavedFiltersSection` gains an optional `counts` map keyed by saved-filter id and renders a quiet
count badge on each row, with an accessible "N items" phrase and a `data-saved-filter-count`
attribute. Both callers supply the map.

- `FilterPanel` computes each visible preset's count over the board's card set with
  `matchesFilters`, using the saved filter's own text and property filters and its initiative
  scope; it does not use the live filter state.
- `BoardSearchView` computes each visible preset's count with `searchBoard`, turning the saved
  filter's stored text into the Search query, stripping text from the property filters, and
  running with stage `all` and no current query/filter state. Counts are memoised over the board
  work and saved-filter list.

Both counts update with live board items and saved-filter edits, and read 0 when nothing matches.
