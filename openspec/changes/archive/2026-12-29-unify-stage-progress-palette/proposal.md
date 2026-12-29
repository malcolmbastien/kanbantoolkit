# Proposal

## Why

The separate Delivery chart palette from Stitch's earlier review used slate for Committed, which
reused Discovery's Ideas family, and indigo/sage for In Progress and Done, which did not match the
Delivery colors blue/burnt terracotta/emerald. Progress indicators and columns described the same
stages in different colors, and one of the chart hues was shared across the two boards.

## What Changes

- Use the six-family column palette for Delivery progress as well: Committed blue, In Progress
  burnt terracotta and Done emerald, with legacy Backlog as Ideas slate and Not Started as
  Committed blue.
- Align progress pips (`BUCKET_DOT`), status dots and chart marks with the same column families.
- Remove the separate chart stage-color tokens; keep only neutral chart furniture
  (`--color-chart-{track,grid,axis}`).
- Keep the six families unique across Discovery (slate, yellow, taupe) and Delivery (blue,
  terracotta, emerald).

Out of scope: changing any of the six column colors, discovery chrome, or chart layout.

## Capabilities

### Modified Capabilities

- `board-model`: Delivery progress shares the six-family column palette with no family reused
  across Discovery and Delivery.

## Impact

- `src/lib/colors.ts`, `src/index.css`, `src/dark.css`
- `src/lib/legibility.test.ts`, `src/components/StageProgressBar.test.ts`, `e2e/hierarchy.spec.ts`
- `docs/stage-colour-style-guide.md`, `docs/metrics.md`, `docs/reading-a-board.md`, `AGENTS.md`
