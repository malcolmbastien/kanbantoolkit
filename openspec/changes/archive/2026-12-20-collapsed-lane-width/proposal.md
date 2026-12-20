# Proposal

## Why

Folding a sub-row shrank the workflow lane’s height, but folding a sub-column left its parent
column at the full width of the folded leaf. The board kept empty horizontal room the folded rail
did not need, and the columns beside it did not receive it.

## What Changes

- At Compact, Summary and Full detail, a folded column or subcolumn counts only its rail in its
  parent’s width, not a leaf column’s share; the parent column narrows and the freed width goes to
  the other columns.
- A folded row no longer sets its parent’s width; the widest open row does.
- When every sub-column is folded, the parent keeps its rails and enough room for its header, with
  no leaf share. Expanding restores the width.
- At Mini on a wide window the four top-level stage columns keep their equal shares; inside a split
  column, folding a cell still releases its room to the open cells.

Out of scope: folded workflow bands, the initiatives flow’s section widths, and any change to the
folded strip’s styling or hit targets.

## Capabilities

### Modified Capabilities

- `board-model`: folded sub-lanes release the horizontal width they no longer need.

## Impact

- `src/components/board/LaneBox.tsx`
- `e2e/design.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
