# Proposal

## Why

The Work map showed only delivery initiatives and the people attached to them. People whose
contribution sat entirely in Discovery — shaping options before commitment — disappeared from the
map. Turning each option into a node would clutter the graph and expose work that is intentionally
lightweight, so the contribution should read as one collective group instead.

## What Changes

- Add one amber dashed **Discovery** group node to the Work map whenever at least one person is
  assigned to a live discovery option on the board.
- Connect each such person once to that group, including people who also work on delivery
  initiatives; a person assigned only to discovery now appears on the map connected to Discovery
  alone.
- Show the same group in the Map, as one full-width first card in the List, in the board overview
  and in a selected-group inspector that lists its people without option titles or an **Open
  initiative** action.
- A person's inspector shows Discovery as one connection row with the live option count, not
  individual option rows.
- Keep discovery options out of delivery initiative nodes, connections and delivery counts, and
  keep option titles off the Work map.

Out of scope: adding option nodes, showing option details, or changing Timeline, Planning, Flow or
Dashboard discovery exclusions.

## Capabilities

### Modified Capabilities

- `work-map`: the map groups people on live discovery options into one Discovery group.
- `discovery-flow`: Work map shows discovery contributors only through that single group.

## Impact

- `src/domain/workMap.ts`, `src/domain/workMapLayout.ts`, `src/components/WorkMapView.tsx`
- `src/domain/workMap.test.ts`, `src/domain/workMapLayout.test.ts`, `src/domain/discovery.test.ts`
- `e2e/workmap.spec.ts`, `e2e/phone/workmap.spec.ts`, `e2e/discovery.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`, `docs/board-types.md`, `docs/specs.md`
