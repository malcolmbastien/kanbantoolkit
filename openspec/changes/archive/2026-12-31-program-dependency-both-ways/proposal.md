# Proposal

## Why

A Program Work map dependency could run both ways between the same two teams, but the map grouped
edges only in one direction and labeled its node **Depends on**, implying a direction the map does
not know. Two nodes or two red connections could appear for one team pair.

## What Changes

- Treat a team pair as one unordered connection on the Program Work map: one red line and one
  clickable **Dependencies** node carrying the combined count across both directions.
- Keep the map node direction-neutral; selecting it opens the team dependency inspector for every
  edge between the pair, in either direction.
- Split the dependency inspector into a section per direction, each naming the direction, its
  program initiatives and its waiting and blocking work.
- Share the pair selection across direction rows and team inspector rows.

## Capabilities

### Modified Capabilities

- `work-map`: Program dependency nodes and the dependency inspector account for dependencies in both
  directions between two teams.

## Out of Scope

- Team Work map external dependencies, layout algorithms or changing dependency direction semantics.
