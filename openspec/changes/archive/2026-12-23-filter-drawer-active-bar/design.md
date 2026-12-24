# Design

`FilterPanel` computes `activeSaved` once from `hasActiveFilters(filters)` and `sameFilters`, and
uses it for both the saved-filter row and the header bar. The old `data-filter-summary` block,
including its no-filter `N cards on this board` branch, is removed. When `filtersActive`, a
`data-filter-active-bar` region renders outside the scrolling body (under the drawer header) with
a saved-filter line and match count, plus `data-filter-panel-clear`. The scroll container keeps
`data-filters-scroll` for browser coverage. Counts and Clear update live; clearing removes the bar
and leaves saved entries intact.
