# Design

- `BoardSearchHit.match` becomes optional. `searchBoard` skips `matchOf` when the query is blank,
  still applies the board's filters and search-only stage, and includes every live item on the
  board in board order. `sortBoardSearchHits` keeps board order for relevance when there is no
  match; title and newest still sort.
- `BoardSearchView` drops the no-query prompt and its "N live items" summary. With no query it
  renders the same table/list without match excerpts; pagination says items rather than results.
  A filter set that empties the default list gets its own no-matches empty state.
- `store.openBoardSearch` stays an explicit-query door (global finder bridge). `setView('search')`
  checks for a board text filter first, then typed global-search words: the former clears
  `filters.text`, the latter clears `search`, and Search opens with that text as its query;
  otherwise it reuses the existing Search query.
