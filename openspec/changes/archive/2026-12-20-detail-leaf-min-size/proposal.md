# Proposal

## Why

One shared leaf floor made Full cards too narrow while a nested split gave its cells equal tracks
regardless of how many child columns they held, cutting off the second child under a parent column.
Each detail level draws a different amount of card, so each needs its own minimum leaf width, and
nested splits need to allocate room by side-by-side leaves including the gaps between them.

## What Changes

- Give each detail level its own minimum leaf column width: Mini 112 px, Compact 200 px, Summary
  240 px, Full 280 px.
- Weight nested split cells by the side-by-side leaf units inside them, with recursive minimum
  widths that include split gaps and the top-level column border, so nested columns never clip.
- Keep the row-split widest-row share and the 100%-fill-when-floors-fit rule.

## Capabilities

### Modified Capabilities

- `board-model`: leaf columns keep a per-detail minimum and nested splits fit inside their parent.

## Impact

- `src/domain/boardDetail.ts`
- `src/components/board/LaneBox.tsx`
- `src/components/BoardSummary.tsx`
- `src/components/BoundaryWorkflow.tsx`
- `e2e/design.spec.ts`, `e2e/detail.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
