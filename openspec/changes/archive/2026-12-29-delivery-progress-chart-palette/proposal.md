# Proposal

## Why

Delivery progress bars and charts drew the three delivery stages in the same saturated blue, burnt
orange and emerald as the stage columns. Adjacent on a bar they did not read naturally as not
started, in progress and done. A Google Stitch colour review of the Delivery views recommended a
calmer semantic chart palette while leaving the six board column families intact.

## What Changes

- Give Delivery progress bars, the Cumulative Flow diagram, the drawer Flow split, progress pips
  and dashboard chart marks a semantic chart palette: slate for Committed / Not started, indigo for
  In Progress, sage green for Done, with themed track, gridline and axis tokens, in light and dark.
- Keep board columns, stage chips, timeline bars and other stage furniture on their existing
  six-family column palette.
- Record the Stitch recommendation and tokens in the stage colour guide.

Out of scope: changing stage column colours, chip semantics, warning or blocked colours, type or
tag colours, or chart layout and readings.

## Capabilities

### Modified Capabilities

- `board-model`: Delivery progress bars and the Cumulative Flow diagram share a semantic chart palette distinct from column families.

## Impact

- `src/index.css`, `src/dark.css`, `src/lib/colors.ts`
- `src/components/StageProgressBar.tsx`, `src/components/CardParts.tsx`, `src/components/Card.tsx`, `src/components/ManagementDashboard.tsx`, `src/components/metrics/Charts.tsx`
- `src/lib/legibility.test.ts`, `src/components/StageProgressBar.test.ts`, `e2e/hierarchy.spec.ts`
- `docs/stage-colour-style-guide.md`, `docs/metrics.md`, `docs/reading-a-board.md`, `AGENTS.md`
