# Design

`layoutWorkMapGraph` accepts an optional marker footprint on an edge and adds marker/node overlap to
the layout cost, so connected teams leave a gap wide enough for the pill. `workMapEdgeMarkerPoint`
samples the drawn route and picks the point with the greatest clearance from every node, breaking
ties by distance to the route midpoint. ProgramWorkMapView places the grouped dependency button there.
