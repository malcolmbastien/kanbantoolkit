# Design

`BoardSearchView` computes `filterStatus = activeSaved ? \`Saved filter: ${activeSaved.name}\` :
filtersOn ? 'Filters active' : 'No filters'`. Both the filter-block header status and the phone
**Filters** toggle render it, with `data-search-active-saved={activeSaved?.name}`, a `title` for a
truncated long name, indigo styling when active, and a small bookmark mark in the header. The
Saved filters menu keeps its own active check/Active label.
