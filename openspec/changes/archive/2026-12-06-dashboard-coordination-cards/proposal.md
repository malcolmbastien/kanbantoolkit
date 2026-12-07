# Proposal

## Why

A program dashboard shows the “Time in column” cards section with every column at zero. A program board does not hold cards, but the demo still gives it an empty cards flow, so the dashboard reads the flow and prints zeroes instead of saying what the board is.

## What Changes

- A coordination dashboard (program or portfolio) SHALL NOT render the Time in column card columns, even when the data carries an empty cards flow.
- In its place it SHALL say where the cards live: on the linked team boards for a program, and on the team boards beneath a portfolio.
- A team dashboard SHALL keep its card-column reading, including genuinely empty columns.

Out of scope: removing the demo's empty cards flow, aggregating linked cards, or changing the cards-flow model.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `dashboard-health`: what a coordination dashboard reads instead of a cards flow.

## Impact

- `src/components/ManagementDashboard.tsx`
- `e2e/dashboard.spec.ts`
- `docs/board-types.md`, `openspec/specs/dashboard-health/spec.md`
