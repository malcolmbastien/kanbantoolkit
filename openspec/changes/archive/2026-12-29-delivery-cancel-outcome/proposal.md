# Proposal

## Why

Delivery work and discovery options both used **Discard**/`Discarded` when they left a board
unfinished. In delivery language that is a cancellation: the card or initiative was stopped, not
thrown away as an exploratory option. Discovery work keeps the discard word, while delivery work
should read **Cancel** and be recorded as **Cancelled**.

## What Changes

- Unfinished delivery cards and initiatives offer **Cancel** in the card menu, drawer More menu and
  bulk bar; its confirmation asks the same optional reason and its dismiss action reads **Keep**.
- Delivery cancellation records `Cancelled` in the Archive, a `cancelled` history entry and the
  archive outcome label; the item keeps its placement and restores to its previous cell.
- Cancelled children read **1 cancelled** in initiative health and **cancelled** in the drawer,
  never discarded, and are excluded from progress as before.
- Discovery options keep **Discard** / **Discarded** everywhere, with no Cancel, Archive or Delete.
- Completed delivery work remains **Archive** / **Completed**, and mixed selections archive finished
  work while cancelling the rest.

Out of scope: deletion, auto-archive timing, restore rules, archive listing scope and board
templates.
