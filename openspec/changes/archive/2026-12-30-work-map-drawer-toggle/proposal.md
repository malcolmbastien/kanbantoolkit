# Proposal

## Why

Opening a work item from a Work map inspector closed the existing card drawer when the press was
treated as an outside press, and pressing the same work item again never dismissed the drawer.
Clicking elsewhere in the inspector should behave like clicking the board's empty ground.

## What Changes

- Keep Work map open actions outside the shell's empty-ground dismissal so another item switches
  the open card drawer and the same item's button toggles the drawer closed.
- Stop exempting the whole Work map inspector: pressing anywhere else in its sidebar dismisses the
  card drawer while leaving the Work map and inspector in place.

## Capabilities

### Modified Capabilities

- `work-map`: Work map open actions switch or toggle the card drawer; pressing elsewhere in the
  inspector dismisses it.

## Out of Scope

- Other board views, card drawer content or Work map graph layout.
