# Design

`BoardSearchView` renders one filter card. On a wide window it opens with the **Filters** heading,
status and **Clear filters** at the top, then the query label, input and the summary/keyboard hint
row, then the **Saved filters** row and the seven-field grid, **Stage** and **Signals**. On a
phone the query field and hint stay visible above the **Filters** toggle, and the inner
`#board-search-filters` block (heading/status/Clear, saved filters, fields, Stage, Signals) is
mounted only when the toggle is open. No separate search/sort card remains.

`filtersOn` includes `hasSavableFilters` (which already includes the trimmed query) or an active
stage; `clearEverything` calls `clearFilters()`, `setBoardSearch('')` and resets stage. The query
therefore shows **Filters active** and the Clear control, and Clear returns to **No filters** and
the full live list.

Sorting is removed: `BoardSearchView` drops its sort state and select, and the summary is just the
result count for the query. `boardSearch.ts` keeps its relevance comparator (matched-field order,
then board order) inside `searchBoard` and loses the public `BoardSearchSort` /
`sortBoardSearchHits` API and its sort tests. Phone and accessibility behavior otherwise remains.
