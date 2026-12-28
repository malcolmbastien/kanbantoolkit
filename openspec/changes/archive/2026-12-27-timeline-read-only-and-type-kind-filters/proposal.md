# Proposal

## Why

The Timeline carried hover date/link icons plus drag-to-reschedule, resize, multi-select, undo/redo
and link authoring interactions while the side drawer already edits dates and dependencies. The
dashed rolled-up marker was also unexplained, and readers had no way to narrow the plan by a card's
type or an initiative's kind.

## What Changes

- Make the Timeline read-only for dates and links for now: remove the hover link/calendar icons,
  drag/resize/keyboard scheduling, multi-select, undo/redo, cascade controls and link authoring.
  Bars, markers and labels open the item's side drawer; an undated item's **Schedule** button
  opens it on Overview. Dependency lines remain visible and selectable for their detail.
- Add a **Marks** legend describing target windows, single-day targets, due dates and the dashed
  rolled-up-from-children outline.
- Add **Card type** and **Initiative kind** filters with matching counts, carried by `tltype` and
  `tlkind` and saved views.

Out of scope: re-adding direct timeline authoring later, and dependency editing outside the drawer.
