# Proposal

## Why

The Work map's first layout put every person in one column and every initiative in another. That
showed who exists but hid the shape a team lead needs to see: who spans several initiatives, which
initiatives share people, and where the clusters are.

## What Changes

- Replace the two-column placement with a deterministic force layout: connected people and
  initiatives pull together into clusters, unrelated nodes separate, and a rectangle-resolution
  pass ensures no cards overlap.
- Keep bounded, reproducible coordinates and the existing fit/pan/zoom and phone touch floor.

Out of scope: changing the graph data, cards, selection, inspector or list reading.

## Capabilities

### Modified Capabilities

- `work-map`: the Map layout clusters connected people and initiatives deterministically.
