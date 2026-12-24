# Design

`SearchSavedFilters` renders `activeSaved ? activeSaved.name : 'Saved filters'` in its trigger,
with `aria-label` `Saved filters: <name>` when active (so the visible name is in the accessible
name), a full-name title, and `data-search-active-saved` on the trigger. Long names truncate in a
`max-w` container.

`BoardSearchView` renders the header status span only when no saved filter is active
(`Filters active` or `No filters`). The phone toggle keeps `filterStatus`, which still uses
`Saved filter: <name>` when active so the closed filter block identifies the saved set.
