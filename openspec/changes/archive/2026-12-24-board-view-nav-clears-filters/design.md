# Design

`store.ts` uses `viewOf` to notice when `setView` actually changes the active board view. On a
view change it writes `filters: NO_FILTERS` and `boardSearch: ''`; entering Search then uses
`openBoardSearch('')`. The same view click leaves its current state alone. `openBoardSearch`
itself clears live filters while setting its explicit query, so the global finder bridge starts
with its words and no carried card filters. `selectBoard` also clears live filters and the old
Search query, matching a fresh board section.

The previous `setView('search')` branch that moved the drawer Text field or finder words into the
Search query is removed. URL intentions are still applied after `setView` by `useUrl`, so explicit
`?q=` and `?filters=` links continue to work, and browser history still restores a Search query
from its URL.
