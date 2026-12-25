# Proposal

## Why

Flow and Planning opened with large always-expanded glossary blocks and long explanatory notes
above and inside their charts, pushing the readings below the fold. Flow's bottom panel was also
still titled **Planning** after Planning became a board view of its own, and its CSV export sat in
the lower controls row rather than beside the readings it exports.

## What Changes

- Move the time definitions in Flow and the delivery definitions in Planning behind an inline
  **Definitions** info control, and each chart/panel explanation behind a compact info control, so
  long notes appear on hover, focus or tap instead of permanently occupying vertical space.
- Move the forecast trial assumptions behind each forecast card's info control while keeping the
  counts, dates and refusals visible.
- Put Flow's **Export CSV** at the top-right of the Flow header card.
- Rename Flow's bottom **Planning** panel to **Forecast**.
- Update browser coverage, guides and capability specs; no data model, persistence or runtime
  change.

Out of scope: changing what any metric measures, forecast math, refusals, CSV columns, or the
Planning view's URL and filters.

## Capabilities

### Modified Capabilities

- `metrics`: Flow explanations become on-demand controls, CSV export moves to the header card, and
  the lower panel is named Forecast.
- `initiative-planning`: Planning definitions, panel notes and forecast assumptions become
  on-demand info controls.
