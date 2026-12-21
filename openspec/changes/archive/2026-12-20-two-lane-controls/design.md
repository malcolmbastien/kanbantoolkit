# Design

## One pair, one component

The cards flow, the initiatives flow and the template editor all render the same
`LaneEditControls` component. Previously the initiatives view repeated the cluster inline; it now
calls the shared component too, so the two controls, their menus and their labels cannot drift
between surfaces.

The existing joined group (`CtlGroup`) remains the visual frame, with two 20px buttons: a gear for
**Column properties** and a generic layout-panel glyph for **Layout options**. Labels live in
`title` and `aria-label`; the layout trigger adds `aria-haspopup="menu"` and `aria-expanded`.

## What lives where

- **Column properties** opens the existing `LaneSettings` popover. It owns the lane's fields:
  name, WIP limit, kind, policy and exit criteria. Its footer keeps Done.
- **Layout options** opens a fixed-position menu anchored below the trigger, clamped to the viewport
  and flipped above when there is no room below. Each item is a labelled button with an icon;
  disabled actions stay visible with their reason. The menu is built from the lane's current
  capabilities, not from a fixed list: a leaf gets split items, a container gets add/flip, a
  non-top lane gets move and sibling actions, and a non-top lane gets Remove lane. It closes on a
  choice, Escape, a press outside, scrolling or resize; Escape returns focus to the trigger.

## Why Remove lane moves

Removal changes the lane's structure, not its fields. Putting it with the properties kept a
destructive action inside a text-and-value popover while the layout menu was otherwise incomplete.
The existing rule stays: only a non-top lane has Remove lane, a cards lane holding cards keeps it
disabled with its reason, and pressing it removes the lane immediately with no confirmation.

## Unchanged

Top-level typed columns remain fixed in place: their layout menu offers split/add/flip only. Move
labels and the insert/duplicate labels still read from the parent's arrangement (column or row).
Inline title renaming in Edit layout stays where it is; the properties popover still carries Name
for the same lane.
