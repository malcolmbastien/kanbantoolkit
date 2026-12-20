# Proposal

## Why

A folded row's top and bottom rules ran to the column edge without side borders, and the top-level
column's rounded clip cut off its bottom sides. The folded band should read as a complete outlined
object whose bottom curve follows its column.

## What Changes

- Give the folded row band all four accent borders so its side borders stay visible.
- Keep its top corners square and let its bottom corners follow the column's inner radius when it
  ends the column, so the column clip no longer cuts the sides off.

## Capabilities

### Modified Capabilities

- `board-model`: a folded row band keeps its side borders and follows the column curve at its foot.

## Impact

- `src/components/board/LaneBox.tsx`
- `e2e/design.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
