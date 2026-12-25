# Design

The force simulation produces a clustered starting layout. A deterministic coordinate-descent
pass then evaluates small moves for every node against a cost: card overlaps, edge-edge crossings
between edges with no shared endpoint, straight edges passing through unrelated padded cards,
near-parallel incident edges, edge length and overall bounds. Only improving moves are kept, so
clusters remain compact while crossings and card-blocked edges fall.

`workMapEdgePath` tries a small set of bend values in deterministic order and picks the first curve
that avoids all unrelated cards, or the curve with the fewest collisions when every candidate is
blocked. `workMapLayoutMetrics` exposes overlap, crossing and blocked-edge counts for unit tests.
