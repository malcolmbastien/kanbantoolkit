# Design

A new `FiltersControl` component replaces the two duplicated Filters buttons in `BoardView`
(the handheld row and the wide secondary bar). It renders a split control (`data-filters-control`):
the main button keeps `data-filters-toggle`, the **Filters** name and accessible name, and opens
or closes the filter drawer; the adjacent chevron (`data-quick-filters-toggle`, accessible name
**Quick filters**) toggles the quick menu. The chevron wears the indigo active state when any quick
filter, the menu or the drawer is active.

The menu is a `role="menu"` with `role="menuitemcheckbox"` items named **Blocked**, **Overdue**,
**Due soon**, **Late start** and **Unowned**. Each toggles the matching boolean on `filters`
through the same store action the drawer uses, so matching, Dim/Hide display, the active-filter
bar, the floating notice and saved filters behave identically. Selecting an item leaves the menu
open; Escape closes it and returns focus to the chevron, arrow keys/Home/End move between items,
and an outside click, scroll or resize closes it. Opening the menu while the drawer is open calls
`toggleFilters` first; opening the drawer closes the menu.

The menu is rendered in a portal anchored below the chevron (or above when there is no room),
clamped inside the viewport so the secondary bar's horizontal scroller or backdrop never clips it.
The chevron and items use the app's `tap` utility so coarse pointers get at least a 44px target.
