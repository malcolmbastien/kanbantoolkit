# Design

In `BoardSearchView`, replace `filterCount = activeFilterCount(...) + stage` with
`filtersOn = hasActiveFilters({ ...filters, text: undefined }) || stage !== 'all'` (the existing
`activeFilterCount` import can go). The header status and phone toggle render
`filtersOn ? 'Filters active' : 'No filters'` with the existing styling. No other behavior changes:
Clear filters only renders when active, Saved filters keeps its active check, and field options
still show multiple selections as their own labels.
