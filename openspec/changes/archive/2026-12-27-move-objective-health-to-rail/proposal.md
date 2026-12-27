# Proposal

## Why

The four objective-health tiles sat on the right half of the top period card, directly above the
selected objective's detail card. That made the health reading look like it described the
selected objective, while the objective list it actually summarizes sits on the left.

## What Changes

- Remove the health dashboard from `PortfolioPeriodSummary`; the period card keeps the period
  identity, phase, picker, time reading and elapsed bar.
- Render `PortfolioObjectiveHealth` at the top of the left `data-objective-rail` column above the
  Objectives heading and list, in a two-column tile grid.
- Update e2e geometry coverage, guides, AGENTS and the initiative-hierarchy spec.

Out of scope: the health rules, counts and the objective rail items.
