# Proposal

## Why

A force layout groups connected work well, but it can still leave edges crossing each other or
running behind unrelated cards, which makes a busy map difficult to read. Placement and edge
paths should work together to keep the connections legible.

## What Changes

- Refine the deterministic Work map layout with a local search that penalises node-card overlaps,
  edge crossings, edges passing behind unrelated cards, and near-parallel edges leaving one node.
- Route each edge with a curve that bends around unrelated cards where a clear curve exists.
- Keep layout and edge paths deterministic and bounded.

Out of scope: the graph data, list reading, selection, inspector and phone controls.

## Capabilities

### Modified Capabilities

- `work-map`: the Map layout minimises crossings and routes edges around unrelated cards.
