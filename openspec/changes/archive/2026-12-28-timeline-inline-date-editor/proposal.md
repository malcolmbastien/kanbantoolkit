# Proposal

## Why

Editing a timeline item's dates through the full side drawer is slow: it opens unrelated fields
and adds clicks. A compact date editor anchored to the bar, marker, date line or Schedule control
keeps date edits in place without restoring drag handles or link authoring.

## What Changes

- Add an anchored inline date editor with **Target start**, **Target end**, **Due date**, **Save
  dates**, **Clear dates** and **Open details**.
- Open it from a bar, marker, due marker, the label's date line, or an undated item's **Schedule**.
  Label titles and backgrounds still open the side drawer.
- Save and clear through the existing validated schedule seam; invalid windows stay open with a
  reason. Outside presses dismiss without acting underneath; another date trigger switches directly.
- Keep drag scheduling, resize handles, hover link/calendar icons, selection, undo/redo, cascade
  and link authoring off.

Out of scope: restoring drag/link authoring and editing non-date fields inline.
