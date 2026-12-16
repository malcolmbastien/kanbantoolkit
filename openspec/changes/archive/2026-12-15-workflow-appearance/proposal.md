# Proposal

## Why

Every workflow header wears the same small coloured dot, so a board with several flows cannot give
them a recognisable mark of their own. The vocabulary already has a curated icon set and colour
swatches for types and tags; a workflow should be able to use the same language.

## What Changes

- Each board flow may carry an optional preset colour and an optional icon from the curated set.
  Without a colour it keeps its current kind/band default; without an icon it keeps the coloured
  dot.
- In **Edit layout** each workflow header offers a colour swatch and icon picker beside its name,
  on team and coordination board flows. The mark updates immediately and is saved with the design.
- Templates carry each flow's colour and icon, and a board made from a template inherits them.
- The mark is decoration only; it changes no columns, status, rollup, WIP, filter or metric.

## Capabilities

### Modified Capabilities

- `board-model`: a workflow carries a colour and optional icon.
