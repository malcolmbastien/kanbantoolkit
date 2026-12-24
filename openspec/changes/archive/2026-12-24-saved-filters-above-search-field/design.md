# Design

The `SearchSavedFilters` row in `BoardSearchView` renders immediately after the desktop filter
header and before the query block, so the card order is header (with Clear filters),
saved-filters row, query field with summary/hint, then the property grid and Stage/Signals. On a
phone the saved row and query block both stay outside the collapsible `#board-search-filters`
wrapper, so they remain visible above the Filters toggle while the remaining controls still fold
behind it. The saved row keeps a bottom divider to separate it from the query field.
