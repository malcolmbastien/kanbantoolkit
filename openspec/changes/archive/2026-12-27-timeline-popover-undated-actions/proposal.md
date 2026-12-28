# Proposal

## Why

Four Timeline interaction gaps made the chart feel like it was working against the reader:

- The date editor and dependency picker stayed open when the reader clicked outside them, and sat
  over an open side drawer instead of beside the board.
- The hidden-dependency control opened another notice list and then a dependency detail bar with
  **Remove dependency**; the reader wanted the timeline itself to update and show the dependency.
- Undated descendants were counted on a swimlane heading but could not be dated from the Timeline.
- A dependency looked hidden even when both endpoints were on the same board and only the zoom or
  scroll put one endpoint off screen.

## What Changes

- Dismiss the date editor and dependency picker on an outside click through a transparent backdrop,
  and offset both to the left of an open side drawer on a wide window.
- Replace the hidden-dependency notice list with a single count action that expands collapsed
  endpoint lanes and scrolls or fits the timeline so the dependency line is visible; it opens no
  detail bar and offers no removal.
- Include undated descendants in the **Undated — no dates** tray with the same **Schedule** control
  as wholly undated roots; the heading's undated count is a link to that tray.

Out of scope: changing dependency truth, rollups, filters or which items are archived.
