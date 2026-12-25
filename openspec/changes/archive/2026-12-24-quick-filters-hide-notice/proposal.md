# Proposal

## Why

With a Quick filters menu open from the Filters split control, applying a filter raises the
floating **Filters active** notice in the board's top-right corner, directly under the menu. The
menu overlaps the notice, so the count and the notice's **Clear filters** control are partly
hidden.

## What Changes

- Hide the floating **Filters active** notice while the **Quick filters** menu is open, including
  when applying or changing quick filters.
- Show the notice again when the menu closes if a filter remains active; the existing drawer
  visibility rules stay the same.

Out of scope: the notice's counts, its placement, the filter drawer's active-filter bar and the
Quick filters menu's contents.

## Capabilities

### Modified Capabilities

- `board-model`: the floating active-filter notice hides while the Quick filters menu is open.
