# Proposal

## Why

The Work map draws relationships between nodes as plain lines. On dependency connections a reader
cannot tell which item waits on which or which team depends on which without selecting a node or
reading the inspector. Small arrowheads on dependency edges let the map communicate waiting
direction at a glance.

## What Changes

- Add a small chevron arrowhead at the target end of dependency Work map edges:
  - team external dependency edges point at the external dependency they wait on;
  - program team dependency edges point at the team depended on.
- When a program team pair has dependencies in both directions, its single drawn connection keeps
  both arrowheads so neither direction is hidden.
- Keep program contribution edges and person-to-initiative and person-to-Discovery membership lines
  plain: contribution always runs from a team to an initiative by node kind, so an arrowhead would
  only restate the hierarchy and imply flow where the dependency direction is the useful reading.
- Add an arrow cue to the **Depends on** legend entry and match each arrow's active/dim state to its
  line. The **Contributes** entry has no arrow cue.
- Keep the map's SVG decorative; inspectors, lists and accessible names remain the source of truth
  for direction.

Out of scope: changing the dependency data model, routing, selection, the Program dependency node,
or adding arrows to contribution or membership lines, list rows or timeline lines.

## Capabilities

### Modified Capabilities

- `work-map`: dependency Work map connections carry arrowheads and the legend marks them.

## Impact

- `src/domain/workMapLayout.ts` and its tests
- `src/components/WorkMapView.tsx`
- `src/components/ProgramWorkMapView.tsx`
- Work map e2e tests, docs, manual page and `AGENTS.md`
