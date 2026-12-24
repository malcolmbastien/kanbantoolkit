# Proposal

## Why

The board Search view's Type, Priority, Tag and Initiative filters are native selects, so they show
plain text lists and lose the vocabulary styling the rest of the app gives those choices. The
Search filter options should read like the work they filter.

## What Changes

- Replace the native Type, Priority, Tag and Initiative selects in the Search filter block with
  fixed, viewport-aware listbox menus.
- Render card-type marks (colour/icon, None bare), initiative kind marks (falling back to the
  Initiative type mark when a kind is absent), priority chevrons in their tone, and tag colour/icon
  marks in both the options and the selected trigger.
- Keep the seven aligned fields, existing filter semantics, accessible labels, touch sizing and
  the board's native Age and Created selects.

Out of scope: changing filter matching, saved filters, or styling other filter controls.

## Capabilities

### Modified Capabilities

- `search`: Search filter choices carry card, initiative, priority and tag vocabulary styling.
