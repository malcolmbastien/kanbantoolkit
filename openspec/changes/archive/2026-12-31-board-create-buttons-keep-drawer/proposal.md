# Proposal

## Why

With a card side drawer open, pressing an embedded **Add card**, **Add option** or **+ Initiative**
footer dismissed the drawer on mouse down, so the button moved before the click could create work.
Secondary-bar create buttons could dismiss the drawer on mouse down and act again on mouse up.

## What Changes

- Keep an open board side drawer when pressing any embedded or secondary-bar create button.
- Make every create action act on click only, never on mouse down.

## Capabilities

### Modified Capabilities

- `board-model`: create buttons preserve the open drawer and act on click only.

## Out of Scope

- Closing a drawer from empty board ground, from Escape or from its own Close button.
