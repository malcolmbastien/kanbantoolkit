# Design

A pure `boardDiscoverySummary(graph, boardId, issueTypes, flows)` helper in
`src/domain/discoverySummary.ts` resolves the board's own discovery flow and counts its live
placements by effective stage, excluding archived items and Sub-tasks and ignoring placements on
other boards. It returns the total plus `ideas`, `explore` and `readyToCommit` counts.

`BoardWorkspace` builds one reading per work board beside its attention counts and renders an
amber lightbulb stat, `<n> in Discovery`, only when the total is above zero. Its tooltip names the
non-zero stage breakdown. The rest of the strip and portfolio readings are unchanged.
