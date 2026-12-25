# Proposal

## Why

Choosing a My work row on Today currently takes the reader away to the item's board. The drawer is
the quicker reading while reviewing a list, and the row already has an **Open** control for the
journey to the board.

## What Changes

- Choosing a My work row, or its title, opens the item's side drawer on Today without leaving the
  view.
- The row's **Open** control stays the way to navigate to the item's board and open it there.
- Drawer controls use the item's own board scope even while Today remains behind the drawer.

Out of scope: changing how watched-card rows or watched updates open items, or editing Today's
table layout.

## Capabilities

### Modified Capabilities

- `workspace-today`: My work rows open the item drawer on Today while **Open** goes to the board.
