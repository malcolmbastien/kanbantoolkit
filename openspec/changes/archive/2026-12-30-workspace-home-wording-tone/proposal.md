# Proposal

## Why

The blueprint template sheets were a little too dark, the Templates destination showed a
leftover category title (**Uncategorized**) instead of **Templates**, and the virtual category
label read **Unfiled** in the rail.

## What Changes

- Lighten the blueprint paper, grid, line and ink roles in both themes while keeping AA contrast.
- Give Templates its own page title and LayoutTemplate icon, and clear the board category/label
  selection when Templates opens so the title never reads a leftover category.
- Rename the virtual category's user-facing label from **Unfiled** to **Uncategorized** in the
  rail, card footer, board menu, page title and delete confirmation.

## Capabilities

### Modified Capabilities

- `board-home`: virtual category label becomes **Uncategorized**; Templates has its own page
  title.
- `board-model` / `sync`: the virtual category reads as **Uncategorized** in the model and sync
  wording.
