# Design

## Domain

`buildWorkMap` accepts the workspace's `links` and `boards` as optional input, so existing callers
without them still derive the same graph. For each local initiative it follows
`openDependenciesOf` from the initiative and from each live local delivery card rolling up beneath
it. A target placed on the same board is local and ends the chain. Every other target becomes one
`dependency:<itemId>` node with title, stage, board name/kind, resolved assignees and an
`unassigned` flag; an item with no placement reads **No board**. Dependency edges are grouped by
`(from, to)` with the dependent item ids recorded, so several cards under one initiative draw one
edge while the inspector can still name the cards. An `expandedDependencies` set prevents cycles
and duplicate traversals.

The input's open-link filter already excludes completed or archived blockers and finished
dependents, so resolved dependencies leave no node or edge.

## Layout and view

`layoutWorkMapGraph` accepts generic node/edge inputs, making `work` / `discovery` nodes primary
and `dependency` (and later `team`) nodes satellites; `layoutWorkMap` maps the team graph into it
and `layoutProgramWorkMap` maps the Program graph the same way. Dependency edges reuse the
existing card-avoiding routing. Dashed amber edges distinguish dependencies from solid indigo
person connections.

`WorkMapView` renders blocker nodes with their team tag and compact assignment, includes them in
selection, search, the overview and the List's per-initiative **Depends on** section, and adds a
read-only `DependencyInspector` with team, stage, owner(s), **Waits on**, **Required by** (local
cards shown as `via ...`) and no edit action. Search matches blocker title, team, assignee names
and the word **Unassigned**.

## Constraints

All readings are derived from existing items, links, placements and boards: no workspace field,
schema change, migration or persistence. Nothing on the map edits the workspace.
