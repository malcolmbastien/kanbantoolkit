# Proposal

## Why

The row-level popup still hid dates behind a click and left the side drawer as the main editor.
The Timeline should show Target start, Target end and Due date directly on each row, and undated
work should become a bottom section of rows with those same inline fields.

## What Changes

- Replace the desktop popup date editor with `TimelineInlineDates` fields on every dated label row.
  Valid changes save immediately through the validated schedule seam; invalid windows show a reason
  and leave stored dates unchanged; read-only or locked fields are disabled.
- Turn **Items with no dates** into a bottom Timeline section of rows with the same fields. Their
  fields commit together when focus leaves so a plan can be completed before the row moves to the
  chart. No Schedule control or helper paragraph remains.
- Make side-drawer opening deliberate: label titles, bar/marker clicks and undated row titles open
  the drawer; row background and date editing never do.
- Keep drag scheduling, resize handles, hover link/calendar icons, selection, undo/redo, cascade and
  link authoring off. A narrow phone column keeps the compact date sheet opened by tapping a bar.

Out of scope: inline editing of fields other than dates and phone inline fields.
