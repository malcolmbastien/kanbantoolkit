# Proposal

## Why

The lane info icon was the same slate everywhere, so it did not read as belonging to its column's
stage. A stage-offset shade makes the control feel part of the column while keeping it legible.

## What Changes

- Add a per-stage info icon offset ink: slate on Backlog, blue on Not Started, violet on In
  Progress, emerald on Done, including nested cells in that stage.
- Keep full white on an over-limit header and slate on a collapsed header.
- Update browser coverage, guides and the board-model spec.

Out of scope: the info tooltip content, size, hit target and other header controls.

## Capabilities

### Modified Capabilities

- `board-model`: the lane info icon takes its column stage's offset ink.
