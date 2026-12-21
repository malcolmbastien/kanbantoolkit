# Proposal

## Why

Connection strings were measured once and left at their old coordinates when a cards or
initiatives flow scrolled horizontally. On a wide board the cards moved while the blue and red
strings stayed behind.

## What Changes

- A capture scroll listener on the board content repaints connection strings through one
  `requestAnimationFrame` per burst, without re-running edge discovery or measuring every card.
- Each endpoint caches its content-space layout box and its scrollable ancestors; scroll updates
  subtract live offsets and redraw the same curves at the cards’ current positions.
- An endpoint scrolled completely outside its flow’s visible area is not drawn until it returns,
  and the SVG clips to the board content so strings never spill outside it.

Out of scope: changing independent per-flow scrolling into one board-wide canvas, or changing the
hierarchy/dependency edge rules.

## Capabilities

### Modified Capabilities

- `dependencies`: connection strings follow cards when a flow scrolls sideways.

## Impact

- `src/components/ConnectionsLinks.tsx`
- `e2e/connections.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
