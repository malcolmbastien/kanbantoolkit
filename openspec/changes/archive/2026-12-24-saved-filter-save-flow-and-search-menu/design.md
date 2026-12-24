# Design

`SavedFiltersSection` keeps the list and active/delete controls, but owns a `naming` state:

- At rest it shows a **Save current filters** button, disabled when no filter is active.
- Pressing it reveals a focused **Name these filters** input, **Save**, and **Cancel**.
- Save clears the name and collapses the form; Cancel clears the name and collapses it. Enter
  saves when the name is non-empty and a filter is active.

A new `SearchSavedFilters` wrapper in `BoardSearchView` renders a compact **Saved filters** button in
the filter header (showing active styling and a check when a saved filter matches). Its popover
uses fixed positioning clamped to the viewport, closes on outside click, Escape (restoring focus to
the trigger) or viewport resize/scroll, and contains the shared `SavedFiltersSection`. Applying a
saved filter closes the popover; the filter header's active count and results update immediately.
