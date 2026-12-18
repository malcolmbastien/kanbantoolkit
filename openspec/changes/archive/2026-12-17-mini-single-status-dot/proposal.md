# Proposal

## Why

A Mini tile marked a blocker at the top-right and a warning at the bottom-right, so the same tile
had two dot positions for one question: does this card need attention? Settling it on one dot keeps
the tile scannable and makes precedence visual.

## What Changes

- The Mini tile draws a single status dot in its top-right corner.
- The dot is orange-amber for a warning and rose-red when the card is blocked.
- A blocked card's red dot supersedes its warning dot, so a card with both shows one red dot.
- Hover, focus and accessible readings still give the reasons.

## Capabilities

### Modified Capabilities

- `card-alerts`: Mini carries one top-right status dot with blocker precedence.

## Impact

- `src/components/Card.tsx`
- `src/components/Card.test.ts`, `e2e/detail.spec.ts`
- `docs/reading-a-board.md`, `docs/warnings.md`, `docs/using.md`
- `openspec/specs/card-alerts/spec.md`
