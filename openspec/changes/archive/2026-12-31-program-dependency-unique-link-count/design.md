# Design

`buildProgramWorkMap` records the direct `sourceItemId -> blockerItemId` pairs aggregated into each
dependency edge. `dependencyLinkCount` unions those pairs across any set of edges, so an item link
shared by nested program initiatives counts once while distinct links from one item to two blockers
count twice. The node, inspector total and team inspector rows all call it.
