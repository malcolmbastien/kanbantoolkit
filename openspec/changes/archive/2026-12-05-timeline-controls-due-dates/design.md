# Design

## Context

`TimelineView` draws the layout `timelineLayout` returns. The flat timeline and a Program board's grouped timeline share the axis, bars, milestones, people, edge hints and the frozen column. The store already gives every item a `dueDate`, and the URL already carries `zoom`.

## Goals / Non-Goals

**Goals:**

- Make the timeline's controls self-explanatory and its first reading useful.
- Put the due date where a reader can see it without changing the work's status.
- Give the frozen column enough context to be read on its own.

**Non-Goals:**

- Editing dates from the timeline.
- Persisting a zoom or a scroll position.
- Extending the axis to a today that falls outside every dated item.
- Changing the meaning of a due date, a rollup or a section.

## Decisions

- **A due date is a placement, not a second target window.** `placeEntry` accepts a due date when neither target date exists and produces a `due` milestone. When target dates exist, the bar keeps them and carries a separate due offset. The axis takes the union of target and due dates, so a promise after the target end is still drawn.
- **The due marker is a rose diamond, not a bar.** A bar would claim a span the item does not have. A row can therefore show a target span and a due diamond together, and a due-only item is a diamond with no span. The frozen row names the due date, so a marker outside the visible slice is still readable.
- **Zoom is a segmented switch.** `TIMELINE_ZOOMS` is already the ordered set; rendering all of it and marking the active one removes the hidden step between the old plus and minus. The URL writer is untouched, so a link still reproduces the reading.
- **Today is centered once per board.** The scroll is clamped to the axis. A ref keyed by board id prevents a later zoom, collapse or data edit from throwing the reader back; the Today button is the explicit way back. When `layout.today` is null the button is disabled, because there is no day to point at.
- **The frozen column reads like the item.** The board, status, dates and type are in the row; a top-level heading adds its below and undated counts. The chevron is positioned outside the text flow so the heading starts to the left of its children instead of after the toggle. The column is widened to hold a third line.
- **Due dates are derived on every render, never stored on the timeline.** No new persisted field, no schema change, no `PERSIST_VERSION` bump.

## Risks / Trade-offs

- A row with three lines is denser; the frozen column is widened and every line truncates with the full text in the title.
- A due date after the target window can lengthen the axis. That is the reader asking to see the promise, not an invented date.
- Centering today is wrong for a board whose data is entirely historical; the layout already returns no today marker there, and the action is disabled.
