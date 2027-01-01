# Proposal

## Why

The Work in progress tab's two bottom panels were adapted from older full-width readings and did
not fit their paired half-width cards: the in-flight table was dense and the daily WIP-age chart
shrank into unreadable slivers. The Stitch redesign gives each panel a compact reading suited to
its column.

## What Changes

- Replace the in-flight filter table with a compact oldest-stage-age-first list: type mark, title,
  stage pill, blocked marker, age in stage, past-p85/watching status, slim age-vs-stage-p85 bar and
  a footer that expands the remaining cards.
- Redraw **WIP and age** as a weekly stacked chart with a compact summary row (current in flight,
  average age, 8d+ count), horizontal gridlines, an average WIP line, compact age labels and the
  folded weekly table.
- Share the stage sample and stage p85 between **Aging WIP by stage**, **Cards in flight** and
  **Stage cycle time**.

## Capabilities

### Modified Capabilities

- `metrics`: Work in progress presents a compact in-flight list and a weekly WIP-age reading.

## Impact

- `src/components/metrics/WorkInProgressCharts.tsx`, `Charts.tsx`, `format.ts`,
  `src/components/MetricsView.tsx`.
- `e2e/metrics.spec.ts`, `docs/metrics.md`, `docs/using.md`, `AGENTS.md` and the metrics spec.
- No API, schema or storage changes; readings stay derived from recorded moves.
