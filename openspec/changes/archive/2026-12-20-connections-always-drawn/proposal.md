# Proposal

## Why

The scroll-aware Connections overlay hid a string as soon as either endpoint scrolled completely
outside its flow’s visible area. A reader wanted the connections to remain on screen and keep
tracking their cards while panning across a wide flow.

## What Changes

- Every edge with both ends rendered stays drawn while its flow scrolls, including when an
  endpoint is outside the scroller’s visible area.
- Its curve still uses the card’s actual scrolled position; the SVG clips only at the board
  content bounds, never dropping the edge from the DOM.

Out of scope: changing the edge population rules for filtered, folded, archived or boundary work.

## Capabilities

### Modified Capabilities

- `dependencies`: connection strings always stay drawn during horizontal scroll.

## Impact

- `src/components/ConnectionsLinks.tsx`
- `e2e/connections.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
