# Design

## Saved-filter quick access

`savedFiltersForBoard` is the one rule for which presets apply to a board (its own plus legacy
boardless shared presets), used by the drawer and the new `SavedFiltersMenu`. The control renders
only when that list is non-empty and sits immediately left of **Filters** in both secondary-bar
variants. On wide windows it opens an anchored menu beside the button; on a phone it uses a menu
Sheet from the foot. Choosing a preset calls `applySavedFilter` and closes; **Manage filters…**
closes and opens the existing drawer. Active matching uses `sameFilters` like the drawer.

## Date created

`CardFilters.minCreatedDays` is optional, so old saved filters stay valid and `NO_FILTERS` remains
empty. `createdAgeDays` in `dates.ts` measures whole days from `Item.createdAt`; `matchesFilters`
requires a known age at least the threshold when the filter is set. `filtersFromParam` reads
`created:<days>`, `activeFilterCount` counts it once, and `sameFilters` includes it. The Search
view's filter block exposes the same **Created** select.

## Always-selectable choices

The filter drawer no longer computes per-choice counts to disable options. Types, initiatives,
priorities, tags, time-in-lane, date-created and status choices always render enabled; the
workspace's people are listed sorted by name, with Unassigned as a pseudo-entry. A saved filter can
therefore be created before any card matches it.
