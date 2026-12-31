# Proposal

## Why

A Program Work map team dependency stopped at "Team A depends on Team B". A reader could see the
connection but not the work causing it or open any of that work.

## What Changes

- Selecting a team-dependency row on the Program Work map opens a dependency inspector for that
  edge, highlighting its two teams and edge.
- The dependency inspector shows the source/target teams, the program initiative context, the
  **waiting work** items and the **blocking work** items behind the connection.
- Each waiting or blocking work item opens in the normal item drawer while keeping the Program
  Work map team-level, read-only and free of people.
- Dashboard ProgramWorkMap edges retain blocker item ids alongside dependent item ids for both map
  and List selections; update tests, guides and the `work-map` capability spec.

## Capabilities

### Modified Capabilities

- `work-map`: Program team dependencies drill into the work items behind them and open those items.

## Out of Scope

- Adding individual people or assignees to the Program Work map.
- Editing or removing dependency links from the Program Work map.
