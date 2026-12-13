# Proposal

## Why

The Flow screen reports how long work takes (lead, cycle) and throughput, and the drawer's Flow & History tab splits a card's life by stage — but neither surface names the share of that life actually spent under way. Flow efficiency — active time over total time — is that share, and it is the number that turns "cycle time is 20 days" into "of which 4 were working". It needs no new history: the stage split already tracks it per card, so this is naming and aggregating a share the metrics already compute.

## What Changes

- A card's **flow efficiency** is its time In Progress divided by its total recorded time (lead time while in flight or delivered): the share of its life spent working rather than waiting or finished.
- The Flow & History tab shows it beside Waiting/Working/Finished, only while the card has recorded time.
- The Flow screen's summary strip gains a **Flow efficiency** figure: the median per-card efficiency across the same delivered sample lead and cycle are read from (window included), with its sample count and the usual thin-sample note. A glossary line defines it beside Lead and Cycle time.
- Queue/activity marking is untouched by this change: efficiency here is stage-based (In Progress share), as the existing Waiting/Working split already is. If lane-kind history is ever stamped at move time, the definition can be revisited then.

Out of scope: interpreting efficiency targets or thresholds, per-stage efficiency, and any use of lane kind.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `metrics`: flow efficiency joins lead and cycle as a named reading, per card and as a delivered-sample median.

## Impact

- `src/domain/metrics.ts` — `flowEfficiency` on `FlowStats`, `flowEfficiencies`/`flowEfficiencyOf` helpers, and the median in `FlowSummary`.
- `src/components/ItemPanel.tsx` — the Flow & History line.
- `src/components/MetricsView.tsx` — the fifth stat and its glossary entry.
