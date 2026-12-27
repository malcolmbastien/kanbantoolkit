# Proposal

## Why

The timeline can read the plan, filter it and show dependencies, but dates and links still require
leaving the chart or opening the full item drawer. The parity plan's Phase 2 makes the timeline a
safe editor over existing fields without adding new scheduling data.

## What Changes

- Add pure day arithmetic and validation in `timelineSchedule.ts`: moving spans/milestones/due
  markers, clamping resize, milestone collapse, explicit clearing and date validation.
- Add one atomic `setSchedule` store seam that refuses invalid/reversed/archived/locked/viewer
  writes before changing anything, logs each changed date through `fieldEditEntries`, and uses the
  existing `writeItems` sync/offline queue.
- Make writable timeline bars, resize handles, milestones, due markers and unscheduled work edit
  dates: drag on mouse, a small date editor (including **Mark as milestone** and **Clear dates**),
  keyboard/touch access, touch hold to open the editor, and local Undo/Redo.
- Author dependencies on the chart: drag a bar's link handle onto another bar through `canDepend`
  and `addDependency`; select a line to inspect or remove it through `removeDependency`.
- Remove the old read-only requirement from the timeline contract.

Out of scope for this change: multi-select bulk move, manual row reorder, inline column editing,
critical path/cascade, baselines and working-day arithmetic (Phase 3+).
