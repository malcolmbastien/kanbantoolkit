# Proposal

## Why

The objectives editor still carried the reading board behind it and the full objective cards —
health and progress tiles, status controls, mapped initiative details and initiative flows — while
a writer only needs to manage an inventory of objective names, descriptions and key results.

## What Changes

- Make Edit objectives a full-screen, opaque inventory surface that strips the board away.
- Show only objective name, description and key results fields per objective, with compact
  reorder/delete actions and a small per-objective period-options disclosure for move/copy.
- Remove reading dashboards, objective status picker, mapped initiative details, initiative flows
  and the period header from the editor; `PeriodToolbar` becomes just the period picker and New
  objective control.
- Keep Save/Cancel in the inventory top bar and the existing draft semantics.
- Update browser coverage, guides, AGENTS and the initiative-hierarchy spec; archive and validate.

Out of scope: changing the read-mode strategy map, objective cards, periods or health readings.
