# Proposal

## Why

- At Compact detail the type was only a 4px colour edge, so a row of cards with different types
  could not be told apart by their type icons, and a type with no distinct cap colour lost its
  quick visual cue.

## What Changes

- Show the card type's coloured icon beside the 4px left accent edge in Compact rows, using the
  same type icon tone as the Full/Summary header strip and external dependency rows.
- Keep the icon glyph only: no type label words on the row, so the title and one-line compact
  reading stay quiet. A type None or iconless type draws no icon.

Out of scope: Compact row height, hover reading, Mini tiles and type label text.

## Capabilities

### Modified Capabilities

- `board-model`: Compact card rows include the type's coloured icon beside the accent edge.

## Impact

- `src/components/Card.tsx`, `src/components/BoundaryWorkflow.tsx`
- `src/components/Card.test.ts`, `e2e/detail.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`
