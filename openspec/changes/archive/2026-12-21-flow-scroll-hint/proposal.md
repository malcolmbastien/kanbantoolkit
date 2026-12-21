# Proposal

## Why

A workflow row can be wider than the window, and today the only clue that more columns sit off
screen is the browser scrollbar (and, on a wide screen, drag-to-pan if the reader already knows
it). A reader scanning a single row can miss the next stage entirely.

## What Changes

- Each workflow row — every cards flow, the initiatives flow, and the boundary workflow — shows a
  subtle edge fade with a small chevron on whichever side has more columns off screen.
- The right hint appears when more content extends right; the left hint appears once the row is
  scrolled past its start; neither appears when the row fits or has reached that edge.
- The hint is visual only: it takes no pointer events, adds no layout, and is hidden on handheld
  screens where the header's column strip already names every column.
- The hint follows horizontal scrolling, resizing, folding/splitting and other width changes.

Out of scope: automatic scrolling, changing pan/paging behaviour, and vertical scroll indicators.

## Capabilities

### Modified Capabilities

- `board-model`: workflow rows hint at columns beyond their visible edge.

## Impact

- `src/components/board/FlowScrollHint.tsx` (new), `src/components/BoardCanvas.tsx`,
  `src/components/BoardSummary.tsx`, `src/components/BoundaryWorkflow.tsx`
- `e2e/flows.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
