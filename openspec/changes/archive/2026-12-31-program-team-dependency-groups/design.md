# Design

`dependencyEdgesForSelection` resolves a selected dependency edge to every dependency edge with the
same `from`/`to` team nodes, regardless of program initiative. `ProgramTeamInspector` groups
`dependsOn` by `edge.to` and `waitedOnBy` by `edge.from`, rendering one counted button per pair and
selecting the group's first edge. `ProgramDependencyInspector` accepts the resolved edge list,
unions `itemIds`, `blockerItemIds` and initiatives, and lists each unique program initiative and work
item once. Canvas highlighting activates every edge in the selected pair.
