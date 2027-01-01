# Proposal

## Why

The wide side drawer's slide-in translates the panel 16px past the right edge of the viewport, so
opening a card pushes the page into horizontal overflow and flashes a horizontal scrollbar. The
scrollbar animation is undesirable and the drawer does not need an entrance.

## What Changes

- Remove the side drawer entrance animation from the card, filter, activity and My work panels.
- Keep phone sheets, floating menus, callouts, completion stamps and progress glides animating as
  before.
- Assert in the browser test that opening a card drawer draws no page horizontal overflow and no
  drawer animation.

## Capabilities

### Modified Capabilities

- `board-model`: wide side drawers open instantly without sliding or overflowing the page.

## Out of Scope

- Changing phone sheet or menu motion.
- Hiding workflow scrollbars or changing board panning.
