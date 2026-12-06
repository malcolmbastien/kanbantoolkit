# Design

## Context

`placeEntry` already parses an item's target start, target end and due date, and `barOf` turns the placement into a bar. The due marker was a rose diamond; the frozen row named the due date. The comparison the reader needs is between the due day and the plan's finish.

## Goals / Non-Goals

**Goals:**

- Make the contradiction visible where the dates are already drawn.
- Keep the reading derived from the two dates, with no new state.
- Leave an ordinary promise ordinary.

**Non-Goals:**

- Adding a health badge or a warning elsewhere.
- Blocking a move, changing a date, or correcting either value.
- Treating a due date after the target end as a problem; that is slack, not a contradiction.

## Decisions

- **Compare the due date with the target end.** That is the plan's finish. For a milestone made from a start alone, the start is the only target date, so that is what the promise is compared with. For a due-only item there is no target, so the reading is false.
- **One boolean on the bar.** `barOf` sets `dueBeforeTarget`; the surface styles the marker and appends the words. The domain keeps its existing rule that a due date never changes the target window, status or rollup.
- **Amber ring, not a second colour for the diamond.** The rose diamond still says "due"; the amber ring says "this promise sits before the plan". The row adds the same reading in words, so colour is never the only signal.
- **No persisted field and no `PERSIST_VERSION` change.** The comparison is arithmetic over dates the item already has.

## Risks / Trade-offs

- A promise inside the target window is flagged as early. That is the point: the plan ends after the promise is due.
- The message adds a third line of text on a dense row. It is one short phrase and the row already truncates; the full reading stays in the title.
