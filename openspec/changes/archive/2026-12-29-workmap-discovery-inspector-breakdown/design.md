# Design

`WorkMapDiscoveryNode` carries `options` in placement order: each entry has `itemId`, `title`,
`stage` (its effective discovery stage) and `personNodeIds` (its deduplicated direct assignees).
`buildWorkMap` already scans live discovery placements and excludes archived options and Sub-tasks;
it records each placement's stage as it scans.

The selected-group inspector groups `options` by `personNodeIds`: each connected person lists the
options they are assigned to with a stage dot, title and stage label, in placement order; options
with no assignee appear under **Unassigned**. Person headers remain selectable, and map/list/overview
counts keep reading `options.length` without exposing option titles outside the inspector.
