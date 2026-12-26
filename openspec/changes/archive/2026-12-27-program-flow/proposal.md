# Proposal

## Why

Program boards now link specific cards and initiatives workflows from team boards and initiatives
workflows from other coordination boards. Flow was removed from every aggregating board when only
team boards had cards flows, so people coordinating several workflows have no comparative view of
how those workflows are running.

## What Changes

- Offer the **Flow** tab on **Program** boards while keeping it absent from **Portfolio** boards.
- Read each linked cards workflow with the team Flow header's five high-level readings (In flight,
  Delivered in the window, Lead time, Cycle time, Flow efficiency).
- Read each linked initiatives workflow with the Planning view's clocks (Open, In Backlog,
  Delivered in the window, Delivery time, Oldest open).
- Share one window control and URL parameter, keep every workflow independent, and omit the team
  board's detailed charts, forecast and CSV export from the program overview.
- Update browser coverage, guides and the metrics spec.

Out of scope: blended cross-workflow scores, portfolio Flow, new history endpoints, and new
stored metrics.

## Capabilities

### Modified Capabilities

- `metrics`: Flow is scoped per cards flow on team boards and a program board's high-level linked
  workflow overview is added.
