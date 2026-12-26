# Proposal

## Why

The new default workflow glyphs were drawn at the small type-label size with the standard stroke,
so beside a workflow title they looked thin and small and did not carry the workflow's identity.

## What Changes

- Enlarge workflow header marks from a 16px slot/12px glyph to a 20px slot/16px glyph at 2.35
  stroke, keeping the workflow colour and alignment.
- Match the boundary workflow's fixed chain-link mark at 15px in the same 20px slot and stroke.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: card and kind icon sizes, workflow colours, names and behaviour.

## Capabilities

### Modified Capabilities

- `board-model`: workflow header marks are sized and weighted to lead their titles.
