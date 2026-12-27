# Proposal

## Why

Planners need to see which chain controls the finish date, preview the effect of moving a blocker,
move several bars at once, and share or export the reading they are looking at. These are the
remaining P0/P1 parity aids after direct schedule editing.

## What Changes

- Add pure `timelineScheduling.ts`: earliest/latest dates, total/free float and critical links over
  target windows and wait-for links, with calendar-day semantics, missing-date reporting and
  cycle refusal. Add the opt-in **Critical path** lens with rose bars/links, dashed float and a
  legend/report.
- Add pure `timelineCascade.ts` and the opt-in **Reschedule dependents** setting: preview ghost
  bars, shift unstarted dependents forward, leave started/done work fixed as conflicts, allow
  Alt/Option to move only the dragged item, and commit the whole cascade atomically through
  `setSchedule`.
- Add Shift-click multi-select with atomic bulk drag, and ←/→ keyboard move/resize for focused
  bars, milestones, due markers and resize handles.
- Add **Copy link** for the complete reading and read-only **Export CSV** of filtered visible rows
  using the chosen label columns.

Out of scope for this change: manual row order, inline column editing, working-day/weekend
arithmetic, baseline snapshots, print/image export and optional timeline creation.
