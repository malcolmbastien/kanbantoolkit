# Design

In `BoardSearchView`, the filter block keeps a header row with the **Filters** heading on the left
and a `ml-auto flex items-center gap-2` group on the right containing the status (**No filters** or
**Filters active** unless a saved filter matches) and **Clear filters** when active.

Below the header and above the field grid, add a separate row with the `SearchSavedFilters` trigger
and a quiet helper line ("Apply a saved set, or save and update the current filters."). The control
keeps its active name, popover and all actions. The phone toggle is unchanged.
