# Proposal

## Why

A folded row had its count on the left and carried its own rounded inner border, which fought the
column outline's corner and left a gap at the bottom when the last row folded. The row strip should
read as part of its column, with the count where the rest of the board puts it.

## What Changes

- Put a folded row's count to the right of its name.
- Make the folded row a full-width horizontal band flush with its column's sides: no side border or
  inner corner radius, only top and bottom accent rules.
- Let the last open row absorb the remaining height so a folded last row sits flush at the bottom.

## Capabilities

### Modified Capabilities

- `board-model`: folded rows are flush horizontal bands with the count at the right.

## Impact

- `src/components/board/LaneBox.tsx`
- `e2e/design.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
