# Proposal

## Why

A top-level column split into rows counted every leaf cell in every row as if those cells stood
side by side. A column holding a three-column row above a two-column row was therefore given five
leaf widths, pushing the board far wider than its window and leaving one unnecessarily huge column.
The board should keep to 100% of the window when its columns can fit, with a leaf floor that still
lets a six-leaf board fit on a typical laptop.

## What Changes

- Root column width units count side-by-side leaves: a split into columns sums its parts, a split
  into rows takes its widest row.
- The leaf floor is 200 px, matching the split-cell floor, so six leaf columns fit a laptop window
  and the columns fill 100% of the board width whenever their floors fit.
- A board only scrolls sideways when those floors truly cannot fit the window.

## Capabilities

### Modified Capabilities

- `board-model`: row-split columns count their widest row and the board fills the window when it can.

## Impact

- `src/components/board/LaneBox.tsx`
- `e2e/design.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
