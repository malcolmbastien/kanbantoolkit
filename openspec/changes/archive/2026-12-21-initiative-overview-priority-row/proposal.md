# Proposal

## Why

- On an initiative, Overview left Status beside Priority and put Kind on a full-width row below
  Parent, so the compact choices did not share a row the way Priority and Type do on a card.

## What Changes

- Give Status the full row on an initiative, since there is no Column control beside it.
- Place Priority and Kind side by side on the next row, each taking one column of the field grid,
  with Parent directly below as on a card.

Out of scope: the initiative's fixed Initiative type, the Parent selector's choices, and the order
of fields below Parent.

## Capabilities

### Modified Capabilities

- `board-model`: an initiative's Overview places Priority and Kind on one row beneath Status.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/initiative.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
