# Proposal

## Why

The selected card's indigo frame covered most of the 4px type cap but left a small sliver of the
type colour visible beneath the frame's 1px surface gap.

## What Changes

- Widen the selected frame's inner surface band to 2px so it fully covers the type cap on selected
  cards while keeping the 3px indigo frame.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: unselected cards, selection semantics and other card states.

## Capabilities

### Modified Capabilities

- `board-model`: the selected frame's surface band clears the type cap fully.
