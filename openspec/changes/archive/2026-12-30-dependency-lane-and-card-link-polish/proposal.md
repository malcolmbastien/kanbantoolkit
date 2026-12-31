# Proposal

## Why

The Dependencies from other boards workflow repeated full card chrome for read-only external
references, competing with the real board cards above it. Card-face dependency links also launched
the reader onto another board when opening a linked item, and an away-arrow icon added noise once
the link row already showed title, stage and blocked state.

## What Changes

- Prototype the Dependencies from other boards lane as compact summary rows inside each stage
  column, at every board detail level: title, identity when present, home board, waited-on count,
  compact waiting-card links, Open action and selection/highlighting without full card chrome.
- Make card-face dependency link rows open the linked item in the side drawer on the current board,
  keeping the standard off-board notice instead of navigating to another board.
- Remove the diagonal away-arrow icon from card-face dependency link rows while retaining the
  accessibility/title indication for another board.
- Update browser coverage, guides and the `dependencies` capability spec.

## Capabilities

### Modified Capabilities

- `dependencies`: compact boundary summary rows and card-face links opening in the drawer.

## Out of Scope

- Changing the boundary workflow's stages, live-wait filtering, Connections endpoints or companion
  badge/drawer behavior.
- Removing the off-board notice or editing rules from item drawers.
