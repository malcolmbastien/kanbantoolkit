# Proposal

## Why

The Planning history and forecasts spoke in “6/12/24 four-week periods”, an internal throughput
bucket that users will not naturally understand. The Multiple Feature Cut Line Forecaster shows a
clearer direction: forecast each initiative's completion date and compare it with its target,
using ordered initiative-level information rather than asking people to reason about synthetic
period counts.

## What Changes

- Replace the four-week window with **6, 12 or 24 calendar months** and chart history by calendar
  month (canonical URL `months=`, old `periods=` links still read).
- Replace throughput-period Monte Carlo with **lead-time Monte Carlo**: sample each open
  initiative's remaining delivery time from delivered-initiative durations, conditioned on elapsed
  time since commitment; report per-initiative and scope p50/p85/p95 dates, chance by target, and
  counts delivered by a date.
- Replace the period capacity/demand chart with a six-month **Target timeline** comparing target
  months with forecast p85 finish months.
- Show the independent-forecast capacity context: current open WIP against historical average open
  WIP per month.
- Keep throughput as historical monthly reporting only; remove its capacity line and period-based
  forecast inputs.
- Keep the sections, scope chooser, target risk/gaps, age and commitment charts, and shared
  disclosure pattern.

## Capabilities

### Modified Capabilities

- `initiative-planning`: month windows, lead-time forecasts, target timeline, forecast outcomes
  and monthly history readings.

## Impact

- `src/domain/initiativePlanning.ts`, `src/domain/planningWindow.ts`, URL and store docs/tests.
- `src/components/PlanningView.tsx`, `src/components/planning/PlanningCharts.tsx`, docs/specs and
  browser tests. No schema or stored fields; target dates still come from existing item fields.
