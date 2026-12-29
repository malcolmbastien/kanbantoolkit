# Design

`buildWorkMap` scans live placements on the board whose effective stage is a discovery stage
(`isDiscoveryStage`), excluding archived items and Sub-tasks. It collects their ids as
`optionIds` and every assignee once, and when the assignee list is non-empty adds one
`WorkMapDiscoveryNode` (`id: discovery:<boardId>`, `kind: 'discovery'`) after the delivery
initiative nodes. Edges join it to the same `person:` nodes as initiatives, so discovery-only
people appear and shared people gain one extra connection. Delivery initiative person lists stay
driven only by delivery cards and direct assignments, and legacy `backlog` stages are not treated
as discovery.

The layout gives the group a larger `288 × 86` card (`kind: 'discovery'`) and includes it in the
same deterministic force layout and edge routing. `WorkMapView` renders it as an amber dashed group
node with a lightbulb mark and person count, a full-width first card in List, a selectable overview
entry, and a dedicated inspector. Search matches the node by its title, `Discovery`, or through any
of its people. The existing Delivery palette, stage marks and initiative connections are untouched.
