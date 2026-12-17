# Proposal

## Why

Backlog health was a single run-on sentence under the Flow header. A long oldest-card title ran
into the ages beside it, and the count, median and oldest age were hard to scan next to the
delivery figures.

## What Changes

- Backlog health becomes its own tinted band under the header figures, with **Waiting**, **Median
  age** and **Oldest** as three aligned readings in equal columns.
- Each reading uses the same label/value rhythm as the summary figures, and the oldest card's title
  sits in its own truncated line (with its full title on hover) rather than shifting the ages.

## Capabilities

### Modified Capabilities

- `metrics`: backlog health shows its count, median age and oldest age as labelled, aligned readings.

## Impact

- `src/components/MetricsView.tsx`
- `e2e/metrics.spec.ts`
- `openspec/specs/metrics/spec.md`
