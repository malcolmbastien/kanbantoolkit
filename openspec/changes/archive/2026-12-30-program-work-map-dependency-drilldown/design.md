# Design

`ProgramWorkMapEdge` adds optional `blockerItemIds` for dependency edges. `buildProgramWorkMap`
records the blocking item id when adding each dependency edge alongside the existing dependent
source ids, so a team-to-team edge names both sides of the work.

`ProgramWorkMapView` adds `selectedDependencyId`. Selecting a dependency row in the initiative,
team or List inspector selects that edge instead of jumping to a team node; the edge and its
endpoint teams stay lit. `ProgramDependencyInspector` (`data-program-inspector="dependency"`)
shows the "from depends on to" heading, a program-initiative selector, source/target team chips,
**Waiting work** rows from `edge.itemIds` and **Blocking work** rows from `edge.blockerItemIds`.
Each work row opens `openItem(id)`, so a team-board item raises the existing off-board drawer
notice and can be opened on its board; no assignees or person nodes are introduced. Escape,
empty-space clicks and board changes clear the edge selection.
