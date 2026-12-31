# Proposal

## Why

A Program team inspector repeated one **Depends on Team Nova** row for every dependency edge between
the same two teams, and each row opened only one initiative's side of the connection. The team
pair is one reading and should be listed once with a count, opening all the work behind it.

## What Changes

- Group a Program team inspector's **Team dependencies** rows by the other team in both directions
  (Depends on and Waited on by), showing one row per team pair with a count badge.
- Selecting a grouped row opens one dependency inspector covering every edge between that team
  pair: all program initiatives, and the combined unique waiting and blocking work items.
- Highlight all edges between that team pair while selected.

## Capabilities

### Modified Capabilities

- `work-map`: repeated team dependencies between two teams are grouped with a count and expand to
  all details.

## Out of Scope

- Team Work map external dependencies, Program initiative dependency rows or List grouping.
