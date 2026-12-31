# Proposal

## Why

Portfolio cards on Workspace Home carried five reading cells, including **No coverage**, which made
the strip crowded and squeezed the remaining cells. Coverage gaps still live on the portfolio board
itself; the home card needs a concise factual overview.

## What Changes

- Remove the **No coverage** reading cell from portfolio board cards on Workspace Home.
- Keep four equal-width portfolio reading cells: **Objectives**, **On track**, **Watch** and
  **At risk**, including zeroes; portfolio boards and their strategy views still show coverage.
- Update domain readings, browser tests, guides and the `board-home` capability spec.

## Capabilities

### Modified Capabilities

- `board-home`: portfolio board cards carry four factual reading cells without **No coverage**.

## Out of Scope

- Removing **No coverage** from portfolio boards, period health tiles, portfolio search or OKR
  coverage calculations.
