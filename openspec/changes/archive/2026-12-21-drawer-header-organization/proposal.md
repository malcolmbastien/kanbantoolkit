# Proposal

## Why

- On a card with no type, the drawer left an empty band above the title where the type chip
  would sit, because **Mark blocked** held a row of its own under the utility controls.
- The type, title, controls and block action were spread over three rows, so the top of the
  drawer read as disconnected pieces rather than one header.

## What Changes

- Put the type chip on the utility row beside the board chip and the watch, Connections, More and
  Close controls; a card with no type simply has no chip there, with no reserved band.
- Put the title on the row directly below with **Mark blocked** beside it, so the action stays
  with the heading in both typed and untyped cards.
- Keep the blocked callout under the title and the tabs below as before.

Out of scope: the field controls inside Overview, the card face header, and the contents of the
More menu.

## Capabilities

### Modified Capabilities

- `board-model`: the drawer header organizes type, controls, title and blocking in two rows.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
