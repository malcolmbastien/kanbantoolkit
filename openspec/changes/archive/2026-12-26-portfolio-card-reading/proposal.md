# Proposal

## Why

A portfolio board's Workspace Home card read the dashboard's card-attention counts for the
initiatives mapped to its objectives ("4 open 2 blocked 1 waiting"), while opening the board shows
objectives and their period health summary. The card described a population the portfolio does not
manage and disagreed with the board it opened.

## What Changes

- Portfolio board cards read the focused period's `periodPortfolioSummary`: objective total, plus
  On track, Watch, At risk and No coverage counts when non-zero (No objectives when empty).
- Work boards keep the open/blocked/waiting attention reading.
- Update the board-home spec, guides, AGENTS and e2e coverage.

Out of scope: work-board readings and portfolio board content.
