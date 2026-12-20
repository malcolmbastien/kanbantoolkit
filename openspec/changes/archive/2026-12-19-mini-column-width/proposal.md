# Proposal

## Why

At Mini detail on a wide window the columns kept the card-reading floor and flexible width they
need at Summary and Full, so a handful of small tiles sat in very wide columns with unused space.
The overview should read like an overview: narrow columns that keep their names whole, with the
tiles wrapping inside them.

## What Changes

- At Mini on a wide window, cards-flow, initiatives-flow and dependency columns take only the
  width their headers need (`max-content` tracks) rather than the card-reading minimum or an equal
  share of the window.
- A long column name gets its full width; if the columns together outgrow the window, the flow
  scrolls sideways rather than clipping a name or squishing a column.
- Mini on a handheld screen keeps its existing side-by-side shared-width overview, and the other
  detail levels keep their card-reading column floors.

## Capabilities

### Modified Capabilities

- `board-model`: Mini columns on a wide window size to their headers.

## Impact

- `src/components/board/LaneBox.tsx`
- `src/components/DropColumn.tsx`
- `src/components/BoardSummary.tsx`
- `src/components/BoundaryWorkflow.tsx`
- `e2e/detail.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
