# Proposal

## Why

The selected card wore only a 3px indigo outline, which was close to the multi-select outline,
focus ring and drop target and easy to miss among busy cards.

## What Changes

- Give a selected card a layered indigo inset frame with a 1px surface gap, a faint indigo wash and
  a deeper indigo-tinted shadow, drawn inside the card so column edges cannot clip it.
- Lead the type or kind header strip with a small indigo check marker.
- Keep boundary, multi-select, focus and drop-target treatments distinct.
- Update unit/browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: changing selection semantics, multi-select styling or drag/drop targets.

## Capabilities

### Modified Capabilities

- `board-model`: a selected card uses a layered frame, wash, shadow and header check marker.
