# Proposal

## Why

A collapsed sub-column folded to a rounded, tinted vertical strip with a count and expand control,
while a collapsed row sub-lane kept a dashed header and still exposed its contents. The two kinds
of folded lane should read as the same object in their own orientation.

## What Changes

- Any collapsed lane folds to a strip: a column to a vertical rail and a row sub-lane to a
  horizontal strip across its column.
- Both strips share the rounded border, stage/WIP accent tint, expand chevron, count pill and
  name, and both hide the cards or child cells below them until expanded.

## Capabilities

### Modified Capabilities

- `board-model`: a folded row sub-lane draws a horizontal strip in the collapsed column style.

## Impact

- `src/components/board/LaneBox.tsx`
- `e2e/design.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
