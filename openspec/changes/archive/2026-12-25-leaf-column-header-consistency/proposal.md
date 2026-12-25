# Proposal

## Why

After container headers gained their stage tint, an unsplit top-level stage column also wore that
tint while accepting drops, so a coloured header could mean either "drop here" or "group only".

## What Changes

- Only split container headers wear the stage tint and columns/rows glyph.
- Leaf cell headers — including unsplit top-level stage columns — all use the same solid cell
  header and remain the places a card can land.
- Keep the top-level stage identity on the column frame and the no-drop group behaviour on split
  containers.

Out of scope: stage frames, WIP and exit-criteria refusals, and the initiatives flow.

## Capabilities

### Modified Capabilities

- `board-model`: stage-tinted headers mark split containers only; all leaf columns share the solid cell header.
