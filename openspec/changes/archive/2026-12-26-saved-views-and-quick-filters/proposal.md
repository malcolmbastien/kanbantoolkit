# Proposal

## Why

Saved filters remember only which cards match, not how a reader is reading the board, and building a
common narrowing such as blocked or unassigned work means ticking several controls. Readers also
need to send a view to a teammate without asking them to rebuild the filters and layout by hand.

## What Changes

- Extend saved filters into **Saved views** that remember the current filters, text, card detail,
  card sort, grouping, density and filter mode, and restore all of it when applied. Older
  filter-only saved entries stay readable and continue to match under any layout.
- Add **Quick filters** — **My items**, **Urgent**, **Blocked**, **Due soon** and **Unassigned** — to
  the Card filters drawer and the board Search filter block. Each toggles its own facet additively,
  and **My items** is disabled with an explanation when no current person is known.
- Add per-board reading choices in the Card filters drawer: detail, sort order, grouping inside
  lanes and **Comfortable**/**Compact** density. Sorting and grouping are reading order only;
  drag/drop, placement and derived state stay unchanged.
- Add **Copy link to this view** and a share control on every saved view. Links encode the whole
  view snapshot in a URL token, so another browser with no saved entries opens the same board,
  filters, layout and (from Search) query; the token is consumed and normalised away.
- Keep saved views and view choices this browser's own data. Role-scoped shared views stored on an
  instance are out of scope for this change.
- Update browser, unit and server coverage, guides and the board-model and search specs.

## Capabilities

### Modified Capabilities

- `board-model`: saved views remember board reading choices, quick filters toggle their facets
  additively, per-board view controls change card order/grouping/density, and shared links recreate a
  view.
- `search`: Search shares the saved-view list, quick filters, active matching and self-contained
  shared links with the drawer.
