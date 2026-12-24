# Design

Remove `SavedFiltersMenu` from `BoardView`'s handheld and wide secondary bars and delete the
component. The filter drawer keeps using `savedFiltersForBoard`, `sameFilters` and
`applySavedFilter`, so saved-filter behavior and board scoping are unchanged. Test coverage for the
bar shortcut is removed while existing drawer coverage remains.
