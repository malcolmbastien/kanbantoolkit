# Proposal

## Why

Only the board title opened a board from Workspace Home, making the obvious large card mostly inert
and the way in hard to discover.

## Capabilities

### Modified Capabilities

- `board-home`: a board card opens its board from anywhere on the card surface while its own
  favourite, menu and Unarchive controls act without opening it.

## What Changes

- Make the whole board card clickable/tappable to open its board, with a pointer cursor and title
  hover/focus cue.
- Keep star, kebab menu, menu controls and archived Unarchive clicks from bubbling into the card
  open action.

## Out of Scope

- Template cards, board card layout/content or long-press card menus.
