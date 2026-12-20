# Proposal

## Why

Mini columns shrank to their headers and left the right side of the board empty, and different
flow bands ended at different edges. Filling the window with equal top-level column shares aligns
the stage columns down the board and keeps the overview looking like the board beneath it.

## What Changes

- At Mini on a wide window the four top-level stage columns of the cards flows, initiatives flow
  and dependency workflow divide the board width equally, keeping their left edges aligned.
- Each column keeps its full header name, count and controls and at least the 112 px Mini floor;
  Mini tiles wrap inside, and a long header widens its column with sideways flow scrolling.
- Nested split cells divide their top-level column by side-by-side leaf shares and floors without widening it.
- Compact, Summary and Full keep the side-by-side leaf-width shares.

## Capabilities

### Modified Capabilities

- `board-model`: Mini columns fill the board width equally and align across flows; the leaf-width
  share requirement now applies to Compact, Summary and Full.

## Impact

- `src/components/board/LaneBox.tsx`, `src/components/BoardSummary.tsx`,
  `src/components/BoundaryWorkflow.tsx`
- `e2e/detail.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
