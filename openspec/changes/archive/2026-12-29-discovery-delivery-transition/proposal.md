# Proposal

## Why

Discovery and Delivery are two views of one board, with options crossing the commitment gate
between them. Swapping between them was an instant cut, which made them feel like separate places
rather than neighbouring halves of the same flow.

## What Changes

- Switching directly between a board's **Discovery** and **Delivery** views animates the entering
  view: Delivery enters from the right and Discovery from the left, with a 240ms slide and fade.
- Other view changes arrive without the slide, and `prefers-reduced-motion` makes the swap instant.
- The switch remains a view change with no change to URL, state, focus or board data.

Out of scope: animating other view changes, changing the navigation controls, or altering the
Discovery or Delivery layouts.

## Capabilities

### Modified Capabilities

- `discovery-flow`: the Discovery/Delivery swap uses a directional slide-and-fade transition.

## Impact

- `src/App.tsx`, `src/index.css`
- `e2e/discovery.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
