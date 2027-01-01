# Proposal

## Why

Planning already described initiative delivery history and two Monte Carlo forecasts, but it did
not help a planner decide what to commit to, which target dates are at risk, or whether the open
board fits expected capacity. The long single-column reading also hid the relationships between
the forecast, the open list and history.

## What Changes

- Organise Planning into **Plan**, **Open initiatives** and **History** sections kept in the URL,
  with the header readings, window, category and Definitions above them.
- Let the forecast use a selected subset of committed open initiatives, with an inline scope
  chooser; keep the selection view-only.
- Add **Capacity vs demand** for the next four four-week periods using target dates and the
  window's demonstrated p50–p85 capacity.
- Read each open initiative's target end (falling back to due date) against historical finish:
  target-date risk, planning gaps and risk columns in a redesigned open list.
- Add **Initiative age by stage** and **Commitments vs deliveries** charts.
- Add delivery time by period and a demonstrated-capacity line to History; keep the existing
  distribution and delivered list.
- Split the long view into responsive two-column equal-height panel pairs.

## Capabilities

### Modified Capabilities

- `initiative-planning`: sectioned planning workspace, selectable forecast scope, target-date risk,
  capacity-vs-demand horizon, open-initiative risk readings and history trends.

## Impact

- `src/domain/initiativePlanning.ts`, `src/domain/planningSection.ts` and unit tests.
- `src/components/PlanningView.tsx`, new `src/components/planning/PlanningCharts.tsx`.
- Store/URL flow section state, browser specs, docs and the initiative-planning spec.
- No API, schema or stored fields; target dates are read from existing initiative fields.
