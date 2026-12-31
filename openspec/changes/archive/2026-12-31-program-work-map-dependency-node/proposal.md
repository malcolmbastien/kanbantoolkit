# Proposal

## Why

Program team-to-team dependencies were only reachable through a team or initiative inspector row,
so reading what waits on another team took extra clicks. The red connection itself should be the
door.

## What Changes

- Group dependency edges between the same two teams and draw one clickable **Depends on** node at the
  midpoint of the red connection, showing a count when more than one edge shares the pair.
- Clicking that node selects the team pair and opens the Team dependency inspector with every
  associated initiative and waiting/blocking work item.
- Highlight the dependency node with its team pair selection and dim or match it like other nodes.

## Capabilities

### Modified Capabilities

- `work-map`: Program team-to-team connections carry a clickable dependency node opening the team
  dependency inspector.

## Out of Scope

- Team Work map external dependency nodes, map layout algorithms or list view rows.
