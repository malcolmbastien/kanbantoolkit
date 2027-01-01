# Proposal

## Why

When keyboard focus returns to a selected card after dismissing the command palette, the card
paints a second, square focus ring around the wide initiative's outer stack wrapper in addition to
its rounded selection frame.

## What Changes

- Suppress the extra focus ring on a selected card because its indigo frame already marks focus.
- Draw an unselected wide initiative's keyboard focus ring on the rounded card face instead of the
  square outer wrapper.
- Add browser coverage for dismissing the palette on a selected initiative and update guides.

## Capabilities

### Modified Capabilities

- `board-model`: card keyboard focus follows the card face and never adds a second ring to the
  selection frame.

## Out of Scope

- Selection frame styling, stack visibility, dialog focus return or other focus rings.
