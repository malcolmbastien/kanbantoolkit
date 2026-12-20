# Proposal

## Why

Card titles were only a step above the labels around them and were easy to lose among the type
chips, badges and metadata. The name is what a reader scans by first, so it should lead the face.

## What Changes

- Raise a board card's title at **Full** detail to the title type step (15 px; 16 px on a phone),
  for both cards and initiative cards.
- Raise **Summary** and **Compact** titles and the **Mini** hover title to body scale (13 px; 15 px on
  a phone) while keeping their wrapping and truncation rules.

## Capabilities

### Modified Capabilities

- `board-model`: card titles use the larger title/body steps at every detail level.

## Impact

- `src/components/Card.tsx`
- `e2e/card.spec.ts`
- `docs/reading-a-board.md`
