# Proposal

## Why

A single **Send to Delivery** button at the foot of the Ready to commit column made the action read
as a column operation, and with several options forced a menu to choose which one. The action is
taken on a particular option, sending it right into delivery, so it belongs beside that card.

## What Changes

- Remove the column footer hand-off action and its multi-option menu.
- Draw a **Send to Delivery** arrow action to the right of each option in Ready to commit. It sends
  that card directly: the destination picker opens on a Team board, or a Program board's single
  Initiatives destination commits at once.
- Keep the card menu's **Commit to** and the drawer's **Commit…** actions unchanged.

Out of scope: changing commitment rules, the destination picker, exit criteria, WIP or drag rules.

## Capabilities

### Modified Capabilities

- `discovery-flow`: the Ready to commit send action sits beside each option instead of at the column foot.

## Impact

- `src/components/SendToDelivery.tsx`, `src/components/board/LaneBox.tsx`
- `e2e/discovery.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
