# Proposal

## Why

The Flow view already shows cycle time, throughput and cumulative flow, but it does not make two
daily questions easy to answer: where in the workflow work is aging right now, and how long work
typically spends in each delivery stage. The report also presents ten-plus panels in one long
single-column page, so readings that answer different questions are hard to find together.

## What Changes

- Add a **Stage cycle time** reading for delivered cards, per delivery stage: median (typical),
  p85 and p95, with the sample count and the view's thin-sample rule.
- Add an **Aging WIP by stage** reading: open delivery cards are aged in their current stage and
  compared with the historical stage-time percentiles for the same window and scope.
- Show the stage split in the cycle-time scatter tooltip so an outlier card can be read by stage.
- Group the team Flow report into three URL-addressable sections: **Cycle time**, **Work in
  progress** and **Delivery & forecast**. The header readings, filters and Export CSV stay above
  the sections. Wide screens arrange panels in a responsive two-column grid; phones keep one column.
- Keep Program Flow's high-level comparison unchanged and keep discovery work out of every stage
  reading.

## Capabilities

### Modified Capabilities

- `metrics`: stage-level cycle time and aging WIP readings, Flow section navigation in the URL,
  and the shared stage sample rules.

## Impact

- `src/domain/metrics.ts` and a new pure stage-reading module (or exports) with unit tests.
- `src/components/MetricsView.tsx`, `src/components/metrics/Charts.tsx` and new panels.
- `src/lib/url.ts`, `src/lib/useUrl.ts`, `src/store.ts` and view initialisation for the Flow section.
- `openspec/specs/metrics/spec.md`, `AGENTS.md`, `docs/reading-a-board.md`, and targeted Flow,
  phone and accessibility browser specs.
- No API, schema or storage changes; all readings stay derived from recorded moves.
