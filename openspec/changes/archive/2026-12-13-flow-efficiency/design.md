# Design

## Context

`flowStats` already splits a card's recorded life into stage segments with shares, and derives `waitingMs` (Backlog + Not Started), `workingMs` (In Progress) and `finishedMs` (Done). The In Progress share *is* flow efficiency under the stage definition — it is simply never named. `flowSummary` aggregates the delivered sample (windowed by `deliveredSince`) into lead/cycle `SampleStats`; efficiency belongs to that same sample so the three numbers always describe the same cards.

## Goals / Non-Goals

**Goals:**

- One definition everywhere: In Progress time ÷ total recorded time, as a 0–1 share.
- The board figure is the median of per-card shares over the delivered sample — the same sample and the same "thin sample" honesty as lead/cycle.

**Non-Goals:**

- Queue/activity-based active time. That needs move-time kind stamps (see the metrics header's stage-not-lane rule) and is a separate, later decision.
- A weighted aggregate (Σworking ÷ Σlead). Medians match how every other figure on the strip is read, and one long-lived card cannot dominate.

## Decisions

- **`flowEfficiency` lives on `FlowStats`** as an optional field (`workingMs / total`, absent when total is 0), so the drawer reading (`CardFlowReading` extends it) and any other consumer share one computation instead of re-deriving a ratio at each surface.
- **`FlowSummary.flowEfficiency` is `{ n, median }`**, computed from `flowEfficiencyOf` over the delivered sample. `SampleStats` (p50/p85/p95 in days) would be the wrong shape to reuse for a unitless share whose tail percentiles nobody reads; the median and count are the strip's grammar.
- **The strip goes from four readings to five** (`sm:grid-cols-5`, wider basis). The layout comment that kept four equal tracks updates with it; two-column narrow behaviour is unchanged.

## Risks / Trade-offs

- A card created straight into In Progress and delivered same-day reads 100% (or near it) — true under the definition, and the median across a sample is what the strip shows, not any one card.
- Stage-based efficiency counts time in a *queue-marked* In Progress cell as working. That is the known limitation of the stage definition, accepted here explicitly; the kind-based reading remains available later without breaking this number's name.
