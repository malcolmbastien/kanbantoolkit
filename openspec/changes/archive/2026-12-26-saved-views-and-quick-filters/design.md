# Design

## Reading choices, not stored work

`src/domain/boardView.ts` owns pure choices for card detail, sort, grouping and density. The store
keeps per-board maps (`boardSort`, `boardGrouping`, `boardDensity` beside `boardDetail`) and the
existing transient `filterDisplay`; missing map entries mean Manual order, no grouping and
Comfortable density. `arrangeCards` derives lane display order and optional section headings at
render time; placements, ranks, rollup, WIP, exit criteria and warnings are untouched. Density rides
the board surface as `data-board-density` and tightens the existing spacing tokens under that
selector.

## Saved view shape and compatibility

`SavedFilter` gains optional `detail`, `sort`, `grouping`, `density` and `filterDisplay` fields so an
older entry with only `filters` keeps working without invented facts. `sameSavedView` requires
carried layout fields to match the live board and ignores absent ones; applying a saved view restores
the fields it carries and leaves the rest of the board reading alone. Saving or updating captures the
whole live view. `PERSIST_VERSION` moves to 47; migration keeps valid maps/layout fields and strips
unknown ones without discarding the saved entry.

## Self-contained shared links

A share link uses the existing canonical place query plus one `viewState` token: URL-safe base64 of
JSON holding filters and the five reading choices. The token is an intention like `?filters=`: the
URL reader applies it (`applyViewSnapshot`) and the canonical URL write drops it. In Search the
snapshot's text moves into the Search query and out of the filter state, matching how Search stores
its text. Saved rows share their stored snapshot; **Copy link to this view** shares the live one.
The link carries no identity or owner and works on any instance whose workspace has the board.

Role-scoped shared views saved on a server are deliberately deferred: they need a workspace-level
record, ownership and role rules, and the current saved list is local per browser. A self-contained
link solves sending a view without introducing those permissions.

## Quick filters

Quick chips map to existing `CardFilters` facets: My items adds/removes the current person in
`assigneeIds`, Urgent toggles `urgent` in `priorities`, Blocked toggles `blocked`, Due soon toggles
`dueSoon`, and Unassigned toggles `unassigned`. Each toggle preserves every other filter, including
the union of assignees with Unassigned. Without `meUserId`, My items stays disabled and explains
what is missing.
