# Design

## Names and domain model

- **UI term:** Categories. Code names use `BoardCategory`, `boardCategories`, `Board.boardCategoryId`
  so they do not collide with the existing board-scoped `InitiativeCategory` (`initiativeCategoryId`)
  or item tags (`Tag`).
- **Labels:** workspace-level `BoardLabel` with `id`, `name`, `color`; many per board via
  `Board.labelIds`. Labels use the existing vocabulary colour presets.
- **Unfiled:** virtual category id `unfiled`, never stored. A missing or stale
  `Board.boardCategoryId` reads as Unfiled. Deleting a category leaves its boards in Unfiled.
- **Ordering:** definitions keep their creation order; no reorder controls or persisted user sort.
- **Filtering:** one optional category filter plus zero or more labels, conjunctive (a board must
  be in the selected category and carry every selected label). Archived boards stay behind the
  existing show-archived control. Favorites remain a per-browser list of board ids.

## Persistence, sync and server

- Categories and labels are workspace vocabulary, beside `issueTypes` and `boardTemplates`, in the
  `/api/workspace/vocabulary` document. They gain per-list role/scope checks: `board.design` for
  role and `boards:write` for tokens. Board assignments (`boardCategoryId`, `labelIds`) ride on the
  `Board` in the design document (`/api/workspace/structure`); design writes already replace the
  whole boards list.
- Migration `0074` adds `board_categories` and `board_labels` tables and `boards.board_category_id`
  plus `boards.label_ids`; `REQUIRED_SCHEMA = 74`. `PERSIST_VERSION` bumps to 52 with a migration
  initialising empty lists, pruning unknown label ids and preserving existing boards as Unfiled.
- Update workspace types, read/write/validation, vocabulary parse/compare/write, import/export,
  `/api/workspace`, `/api/v1` board and vocabulary views, MCP read/write tools and docs. Stale
  references are tolerated on read: unknown category reads Unfiled; unknown label ids are dropped.
- Seed the demo with a few representative categories and context labels; old and imported
  workspaces start empty. Duplicating a board keeps its category and labels.

## Domain helpers

- `src/domain/boardOrganization.ts` (pure): virtual Unfiled category, board category resolution,
  label id pruning, category/label filtering and uniqueness helpers.
- `src/domain/homeReadings.ts` (pure): one structured reading per board used by cards and list rows:
  work boards always show `open`, `blocked`, `waiting`, `discovery` (including zeroes); portfolios
  always show `objectives`, `onTrack`, `watch`, `atRisk`, `unserved`. Reuses `boardAttention`,
  `boardDiscoverySummary` and `periodPortfolioSummary`; no summary verdict such as “All healthy”.
- Shared board-kind presentation map: Team emerald `Users`, Program sky `Network`, Portfolio violet
  `Layers`, reused by cards, rows, filter chips, template cards and menus.

## Workspace Home UI

- Replace the current header tabs and workspace-view tiles with a left rail inside `BoardWorkspace`:
  primary `All boards`, `Today`, `Files`, `Archive` only where a board exists, `Templates` behind
  `template.manage`; `Categories` with `+` and rows including `Unfiled` first; `Labels` with `+`
  and coloured filter chips; archived-board toggle near `Workspace settings`. No placeholder
  helper copy under headings. No separate Organize screen.
- Main header is `Workspace Home` only, with `Import` and `+ New board`; no page stats strip, no
  Filter boards input, no Sort or Organize. A slim control row holds Cards/List, type chips and
  active filter chips with Clear.
- Favorites use the same card component in a distinct 2-column grid inside a soft warm-tinted
  panel. All boards is a 3-column grid of compact cards, about 136px tall; List is a dense table
  with the same column information and fixed row height.
- Board card: a clear kind badge (the kind icon plus Team / Program / Portfolio) sits separate from
  the board title; fixed reserved two-line description area (blank when absent, no “No description”
  filler); compact structured reading cells with subtle semantic tints; footer with category and
  label chips; favorite star and kebab only. Board card kebab includes category and label pickers;
  category/label rename, recolour and delete live in the rail menus (permission-gated).
- Templates uses existing `TemplateEditor` and store actions with compact coloured cards in the
  main area, plus template-local type chips and card menu (Open design, Duplicate, Rename, Delete).
- Home reading is URL view state (`view=boards`, `tab=templates`, layout, category and labels),
  not workspace data; reload and back restore it. Phone collapses the rail into filter controls and
  keeps one-column cards/list with no overflow, preserving touch targets and 16px fields.
- Colour tokens in `src/index.css` and `src/dark.css`: home canvas, rail, Favorites panel,
  kind-colour accents and reading-cell tints; no `dark:` variants and no external fonts or
  requests. `legibility.test.ts` keeps the class rules.

## Verification

Pure domain tests for filtering/readings, migration tests, client and server vocabulary/design
sync tests, server workspace/import/export tests, and Playwright coverage for Home cards, List,
filters, categories/labels management, templates, Favorites, phone and dark theme. Finish with the
repository checks from `AGENTS.md`.
