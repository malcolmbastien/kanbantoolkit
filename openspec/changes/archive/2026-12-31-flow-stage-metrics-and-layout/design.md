# Design

## Stage durations and sample

`flowStats(record, now)` already returns `segments` for each delivery stage. For a delivered record,
`segments` gives the time in each stage between commitment and resolution, including time across
cells of the same stage and returning to a stage. Stage cycle time selects `committed` and
`inProgress` from those segments; legacy `notStarted` maps to the Committed stage so older
fixtures keep their meaning, and discovery is already excluded by the new-family segment shape.
Cards without commitment or without entering In Progress are excluded from that stage's sample.
`percentile`/`median` and `MIN_SAMPLE` are reused.

## Aging WIP entry time

`stageEnteredAt(record, now)` walks the delivery moves backwards from now to the last transition
into the current stage. A card still in Committed from creation uses its commitment time; a card
that has never left In Progress from creation uses creation time. Moving between cells in one
stage records the same stage and does not reset the clock. The entry is paired with `stageAt` and
`inFlightAt`, so Done, filed and discovery records are omitted. A blocked marker comes from an
open `BlockedSpan` covering `now`.

The shared `stageTimeSummaries(records, now, since)` returns per-stage `n`, `p50`, `p85` and `p95`
for delivered cards in the window. Those summaries are drawn as bars in **Stage cycle time** and as
the percentile zones/lines behind **Aging WIP by stage**, so the p85 cannot disagree.

## UI and URL state

`FlowSection` is `'cycle' | 'wip' | 'delivery'` with default `'cycle'`. It is held in
`metricsSection` as view state, written to the URL as `section` only on `view=flow` and omitted when
default, and validated by `isFlowSection`. `useUrl` applies and normalises it with the rest of the
Flow reading.

`TeamFlowView` keeps its summary header and filter row outside a section tab bar. Each section is
one grid of existing panels plus the new `StageCycleTime` and `AgingWip` components; the scatter
and aging chart span both columns at wide widths. On phones the same panels stack in one column.
`AgingWip` is an SVG chart with accessible card buttons, shared day axis, per-stage p50/p85 zones
and a card list/details equivalent. The scatter tooltip gains Committed and In Progress days from
`flowStats`. Existing panels and their `data-*` hooks stay intact; browser specs switch sections
where they inspect a panel that now lives on another section.

## Out of scope

Program Flow remains the high-level comparison. CSV columns stay unchanged. Blocked time remains
included in stage time, with blocked cards marked on Aging WIP; excluding it is a later choice.
