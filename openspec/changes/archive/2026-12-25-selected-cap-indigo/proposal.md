# Proposal

## Why

Even with the 3px cap and 1px surface band aligned, anti-aliased edges of the selected frame could
leave a faint sliver of the type accent's colour showing.

## What Changes

- Make the type/kind cap beneath a selected card's frame use the frame's indigo, so no edge or
  rounded corner can show the type colour.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: unselected caps, Compact accents and selection semantics.

## Capabilities

### Modified Capabilities

- `board-model`: a selected card's cap under the frame takes the frame's indigo.
