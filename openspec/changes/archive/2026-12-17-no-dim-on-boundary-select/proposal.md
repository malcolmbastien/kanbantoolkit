# Proposal

## Why

Selecting a card in the external dependencies workflow dims every card on the board that does not
wait on it. That receding effect makes the board harder to read while the reader is inspecting a
relationship, and it is unnecessary because the dependents are already outlined and connected by
strings.

## What Changes

- Selecting an external dependency card highlights its dependents and draws the connector strings,
  without dimming unrelated cards on the board.
- Pick-mode dimming is unchanged: cards that are not valid choices still recede.

## Capabilities

### Modified Capabilities

- `board-model`: selecting an external dependency card no longer dims the rest of the board.

## Impact

- `src/components/board/LaneBox.tsx`, `e2e/boundary.spec.ts`, `docs/reading-a-board.md`
