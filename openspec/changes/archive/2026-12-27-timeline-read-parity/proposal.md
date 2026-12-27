# Proposal

## Why

The Timeline is a strong derived programme reading, but it falls short of the market's timeline
and Gantt views as a planning surface: it has only pixel-width zoom steps, no dependency layer,
no search/filter controls, and no explicit milestone vocabulary. This change lands the first
read-parity phase from `docs/timeline-parity-plan.md`.

## What Changes

- Replace the Compact/Normal/Wide zoom with semantic scales Day, Week, Month, Quarter and Year,
  plus Fit, adaptive two-band headers/grid lines, keyboard shortcuts, wheel zoom and URL state
  (`scale`; old `zoom` links still land on a valid scale).
- Draw wait-for dependency lines between visible bars, with conflict colouring when a dependent
  starts before its blocker finishes, a legend, toggle, selectable detail line and a pure date
  conflict rule.
- Add timeline search and filters (board, owner, stage, priority, warnings-only, hide-done),
  an entry count, clear filters and a filter-specific empty state.
- Read single-day targets as **Milestone** in rows/tooltips; keep due promises separate.
- Remove stale Portfolio timeline wording; timeline is available on Team and Program boards.

Out of scope: direct schedule editing, dependency authoring on the chart, critical path/cascade,
baseline and export (Phases 2–4).
