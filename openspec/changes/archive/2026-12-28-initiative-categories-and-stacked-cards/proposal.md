# Proposal

## Why

People expect to set an initiative's type, so the board-owned initiative vocabulary returns under
the clearer name **category**; every surface now calls it Category rather than Kind. Initiative cards
also get a distinctive silhouette again: the earlier folder-edge replacement is undone and the card
uses the illustrated rounded layout with a pale stacked sheet peeking below it.

## What Changes

- **Initiative categories are back and active everywhere.** Boards and templates again carry an
  initiative vocabulary, items carry `initiativeCategoryId`, and Board settings has its Initiatives
  tab, template editor its category list, drawer its Category picker, card menus their Category
  submenu, Timeline and Planning their category filters, Dashboard its category badges and CSV a
  Category column. Server migration 72 renames the old kind tables and column to categories so
  existing labels survive; persisted v50 maps old kind fields onto categories; old `kind`/`tlkind`
  links remain readable as `category`/`tlcategory`.
- **Initiative cards use the stacked-card design.** A wide initiative card has a rounded surface
  with a pale stacked sheet below it, an uppercase Initiative label with target glyph and a
  `done/total cards` pill with layers glyph, title, lineage, progress pips/bar and percentage, tags
  and people. A chosen category adds its soft-tint cap strip above the identity row. Blocked cards
  turn the surface and stack rose. Summary keeps the label,
  pill, title, progress and stack shadow; Compact uses the category's accent slice and icon, or no
  accent when uncategorised.
- **Overview** pairs Priority with Category on an initiative beneath a full-width Status, and
  Parent follows.

Out of scope: changing card types or tags, rollup/WIP/health/dependency rules, discovery flows,
commitment, metrics and CSV shape beyond the renamed category column.
