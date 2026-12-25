# Proposal

## Why

Making top-level leaf columns plain while split top-level columns stayed stage-tinted broke the
consistency of the four top-level stage columns. All top-level columns should read as one row of
stage headers, while a nested container inside a split can still say it is a group rather than a
drop cell.

## What Changes

- Restore the stage-tinted header on every top-level column, whether it is a leaf or a split
  container.
- Give nested split-container headers a slightly deeper tint of their stage, with the layout glyph,
  while nested leaf cells keep the solid cell header.
- Keep split containers as no-drop groups and leaf cells as the drop targets.

Out of scope: changing drop rules, WIP or exit-criteria refusals, or the initiatives flow.

## Capabilities

### Modified Capabilities

- `board-model`: top-level headers stay stage-tinted; nested split containers take a deeper stage tint.
