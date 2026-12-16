# Proposal

## Why

Exit criteria gate a card leaving its cell, but the card face said nothing about them: a person
only found the gate by trying to move the card. A visible indicator shows the checks and how many
are ticked while scanning the board, at every level of detail.

## What Changes

- A card whose cell lists exit criteria shows a **chip** with ticked/total counts in the foot at
  Full and Summary detail, a compact icon-and-count chip on the Compact row, and a marker on the
  Mini tile with the counts carried in its accessible name and hover/focus reading.
- The indicator is amber while any criterion is unticked and emerald once all are ticked; its
  title names the counts and what remains. It is absent when the cell lists none.
- Progress is derived from the card's ticks against the current cell (`criteriaProgress`), so it
  changes immediately when a criterion is ticked, the card moves or cells are edited; it never
  changes status, rollup, WIP, filters or warnings.

Out of scope: a warning badge or health rule, a card-menu entry, and any API or server change.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: the card face shows the exit-criteria progress of its cell.
- `card-alerts`: the Compact row and its reading include the exit-criteria chip when applicable.

## Impact

- `src/domain/exitCriteria.ts`, `src/components/{Card,CardParts,board/LaneBox}.tsx`, `src/components/card/CardFooter.tsx`
- `src/domain/exitCriteria.test.ts`, `src/components/Card.test.ts`, `e2e/exit-criteria.spec.ts`
- `docs/{reading-a-board,using,data-model-v2}.md`, `AGENTS.md`, OpenSpec board-model and card-alerts specs
