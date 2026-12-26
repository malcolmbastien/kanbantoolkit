# Proposal

## Why

Portfolio boards showed a **Boards** tab in Board settings and could link workflows, as if they
coordinated work by team. A portfolio's surface is actually its objectives and the initiatives
mapped to them, so linked workflows were a second, conflicting route into its population.

## What Changes

- Remove the **Boards** tab and linked-workflow panel from Board settings on a portfolio; its
  settings keep only **General**.
- Refuse workflow links to or from a portfolio in the domain and store, and drop stale portfolio
  links from persisted state, workspace files and server reads/writes.
- Base portfolio initiative populations (strategy map, dashboard, timeline, attention) only on
  root initiatives mapped to an objective.
- Update guides, browser coverage and the board-model/dashboard-health specs.

Out of scope: a portfolio's strategy map layout, objectives, periods and key results; program
workflow linking is unchanged.

## Capabilities

### Modified Capabilities

- `board-model`: portfolio settings and workflow-link rules.
- `dashboard-health`: a portfolio dashboard reads only mapped initiatives.
