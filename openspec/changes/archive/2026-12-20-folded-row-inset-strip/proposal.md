# Proposal

## Why

A folded Sub-column shows a rounded, tinted vertical strip inset from its column, which reads
clearly as a folded object. A folded sub-row should use that same treatment horizontally instead
of a full-width band that meets the column's edges.

## What Changes

- A collapsed row becomes an inset rounded strip matching the collapsed column's border, accent
  tint, expand control, count and name, with its count to the right of the name.
- It keeps the same margin from its column as a collapsed column rail; the last open row above
  absorbs leftover height so a folded last row sits at the bottom with that inset.

## Capabilities

### Modified Capabilities

- `board-model`: folded rows use the inset rounded strip treatment of folded columns.

## Impact

- `src/components/board/LaneBox.tsx`
- `e2e/design.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
