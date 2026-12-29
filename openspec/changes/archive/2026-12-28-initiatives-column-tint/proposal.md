# Proposal

## Why

A darker workflow header shelf blends into the board background instead of separating the
initiatives flow from the cards flows. The stage distinction belongs on the columns themselves:
their headers and backgrounds.

## What Changes

- Restore the neutral workflow header shelf shared by every board flow.
- Give a Team board's own initiatives workflow top-level columns a slightly darker stage tint on
  both their header and background than the same stage columns in its cards flows, in light and
  dark themes.
- Keep names, counts, fold controls, marks, edit controls, placements, filters, rollups and
  metrics unchanged.

## Capabilities

### Modified Capabilities

- `board-model`: a team board's initiatives workflow columns wear a slightly darker stage tint
  than its cards columns; its workflow header stays neutral.
