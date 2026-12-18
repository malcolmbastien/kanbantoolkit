# Proposal

## Why

The Mini tile is a small colour tile for scanning type, blockage and warnings. Its extra priority
chevron crowded the corner; prioritised work can be read on hover and in the summary and full faces.

## What Changes

- The Mini tile no longer draws a priority mark.
- The Mini hover layer still shows the 16px priority mark, and Full, Summary and pip previews keep
  their existing priority marks.

## Capabilities

### Modified Capabilities

- `board-model`: the Mini card tile omits the priority indicator.

## Impact

- `src/components/Card.tsx`
- `e2e/detail.spec.ts`, `docs/reading-a-board.md`, `docs/using.md`
- `openspec/specs/board-model/spec.md`
