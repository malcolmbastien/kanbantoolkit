# Design

## Where the progress comes from

`criteriaProgress(item, lane)` in `src/domain/exitCriteria.ts` is the one pure reading: it counts
the cell's criteria (`criteriaOf(lane)`) and those still open (`openCriteria(item, lane)`) and
returns `{ done, total }`. `LaneBox` already knows the cell each card sits in when it builds that
card's summary on a cards flow, so it passes `exitCriteria` only when `total > 0`. `CardSummary`
carries the reading, `summaryEqual` compares it so a tick re-renders only the affected card, and
moving to a cell with no criteria drops the field and removes the indicator.

## One component across the levels

`ExitCriteriaChip` in `src/components/CardParts.tsx` owns the tone and wording: amber while any
criterion is unticked, emerald once all are ticked, with `exitCriteriaLabel(progress)` as its
title and the card's accessible sentence. Full uses it in `CardFooter` after the sub-task chip;
Summary uses it in its footer band; Compact renders the `compact` variant (icon and `1/2`) while
keeping the full phrase in the row's accessible label and hover layer; Mini draws a small amber or
emerald marker on the tile and carries the same phrase in its accessible name and hover layer. A
cell with no criteria draws nothing at any level.
