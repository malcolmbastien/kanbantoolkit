# Design

`dependencyPairKey` sorts the endpoint node ids so a pair is unordered. `dependencyEdgesForSelection`
resolves a selected edge to all edges with that key, and `selectDependency` canonicalizes selection to
the pair's first edge so clicking either direction toggles the same pair. The canvas groups
dependency edges by pair for drawing and for the **Dependencies** marker; the layout still receives
every edge and reserves marker room. `ProgramDependencyInspector` receives the full pair, derives
directed groups in map order, and renders each group with its own initiatives, waiting work and
blocking work.
