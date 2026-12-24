# Proposal

## Why

The board Search view opened empty until someone typed a query, even though it is the board's
review table with filters, saved filters and metadata columns. A person who searched on the board
view with its text filter and then opened Search saw nothing, because that text filter was not
carried into the Search view's own query.

## What Changes

- With no query, the board Search view lists the board's live items, paginated, with filters and
  saved filters still applying; no summary line is shown before a query.
- A query narrows that list as before, with its result summary and match excerpts.
- Opening Search while the board's text filter is set, or after typing in the global finder,
  carries that text into the Search query and clears the source text search, so the matching work
  is shown immediately.
- Empty states remain for a board with no live items and for a query or filter that matches nothing.

Out of scope: changing saved-filter storage, search matching rules, or the global finder's own
result list.

## Capabilities

### Modified Capabilities

- `search`: the board Search view defaults to the board's live-item list and carries a board text
  filter into its query when opened.
