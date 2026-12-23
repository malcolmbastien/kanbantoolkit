# Proposal

## Why

- On Full and Summary cards the type was a chip sharing the header with the warning badges. When
  badges crowded the row the chip shrank and cut the type name off (for example **USER STO…**),
  which made the card harder to read.
- The card already carries a thin top accent stripe in the type's colour; folding the type into
  that edge lets it use the full card width instead of competing with state badges.

## What Changes

- Make a card's type a full-width band across the top of Full and Summary cards, carrying its
  icon and full name in contrast-safe ink on the type's colour.
- Replace the header type chip and thin top stripe with that band; let the warning marks use the
  whole row beneath, and stop truncating the type name.
- Give initiative kind bands and external dependency cards the same band and wrapping rule, and
  keep Compact's left type edge and Mini's coloured tile.

Out of scope: card fields, status, rollup, WIP, warnings, drawer type chip and tagging.

## Capabilities

### Modified Capabilities

- `board-model`: card types, initiative kinds and boundary cards use a top identity band rather
  than a truncated header chip; card title hierarchy notes the band label.
- `appearance`: the dark-theme type signal is the band rather than a chip.

## Impact

- `src/components/CardParts.tsx`, `src/components/Card.tsx`, `src/components/BoundaryWorkflow.tsx`
- `e2e/card.spec.ts`, `e2e/detail.spec.ts`, `e2e/design.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
