# Proposal

## Why

The first workflow scroll hint put a small chevron near the top of the row. The edge signal reads
better as a soft, full-height scrim with a clear circular chevron button centered vertically in
the row, matching the arrow control people already recognise.

## What Changes

- The workflow scroll hint's edge treatment becomes a softer, wider fade scrim into the board
  ground.
- The chevron becomes a round 32px surface button with a subtle ring and shadow, vertically
  centered in the workflow row at the edge; left and right keep their mirrored chevrons.
- It stays visual only (pointer-transparent, `aria-hidden`) and keeps the same per-row edge rules
  and handheld suppression.

Out of scope: making the signal clickable, changing scroll behaviour, or showing it on handheld
screens where the column strip already names the columns.

## Capabilities

### Modified Capabilities

- `board-model`: the workflow overflow hint is a soft edge scrim with a vertically centered
  chevron signal.

## Impact

- `src/components/board/FlowScrollHint.tsx`
- `e2e/flows.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
