# Design

`workMapEdgeMidpoint` walks the same deterministic route samples as `workMapEdgePath` to return the
halfway point. `ProgramWorkMapCanvas` groups dependency edges by `from`/`to`, places one rose pill
button (`data-workmap-node="dependency"`) at that point with a count badge when repeated, and calls
`onSelectDependency(firstEdge.id)`. Existing pair resolution expands that selection to all edges
between the teams, highlighting the line and marker and opening the grouped inspector.
