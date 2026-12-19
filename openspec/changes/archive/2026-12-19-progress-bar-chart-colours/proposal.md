# Proposal

## Why

An initiative’s progress bar used dark column accents — violet and blue beside a dark green —
which were hard to tell apart in thin segments, and the Flow view’s Cumulative Flow diagram used
a separate orange/sky/teal chart palette that did not match the board’s root-level columns. The
root columns are the reference for stage colour coding. Progress bars and the chart should share
one palette built from those Slate, Blue, Violet and Emerald stage hues at a lighter step suited
to filled bars and stacked bands.

## What Changes

- Define one shared stage palette from the root-level column hues: Slate for Backlog, Blue for Not
  Started, Violet for In Progress and Emerald for Done, at the 400 step for bar/chart fills.
- Initiative progress bars — on cards, at Summary, in the Hierarchy reading and in mapped-initiative
  details — use that palette.
- The Flow view’s Cumulative Flow diagram uses the same palette, so columns, bars and chart cannot
  drift into separate colour schemes.
- The bar keeps its Done → In Progress → Not Started → Backlog order, counts, labels and
  accessible text; root column tints, pips, stage labels and status chips keep the same hue coding.

## Capabilities

### Modified Capabilities

- `board-model`: progress bars and the Cumulative Flow diagram share the root stage palette.

## Impact

- `src/components/StageProgressBar.tsx`, `src/lib/colors.ts`
- `src/components/StageProgressBar.test.ts`, `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `docs/metrics.md`, and regenerated screenshots
