# Design

## Context

`axisOf` in `timelineLayout.ts` owns the day domain and the month bands. It previously widened the earliest and latest dates to whole calendar months, which made every month header complete but spent up to a month of empty axis before the first bar and after the last. `TimelineView` draws a milestone's label to the right of its marker, so a marker on the final day pushed the label past the grid.

## Goals / Non-Goals

**Goals:**

- Make the first and last visible days the first and last days of work.
- Keep month headers and day columns aligned when a month is partial.
- Keep the last item's label readable inside the chart.

**Non-Goals:**

- Changing which dates place an item.
- Adding a trailing buffer of empty days.
- Changing the empty-board axis or the today rules.

## Decisions

- **Start and end are the data's own days.** `start` is the earliest placed day and `endExclusive` is the latest placed day plus one local day. The due date still participates through `placeEntry`, so a promise outside the target window still widens the span.
- **Month bands are clipped, not shifted.** Each band keeps its `year` and `month`; `start` is the first visible day's offset and `days` is the number of visible days. The surface already draws a band at `m.days * dayPx`, so a partial first or last month stays aligned with the tick row without a second geometry.
- **A milestone near the end flips inward.** The label and people are one group. When the remaining axis pixels are less than a label's room, the group is positioned `right-full` from the marker instead of following it. The marker stays on its day; only the words move.
- **No empty-day padding.** The user asked for the axis to start on work, so a fixed tail would recreate the problem at the other end. The flip handles the label without blank time.
- **The empty board keeps the current month.** With no placed item there is no span to draw, and the existing "an empty board still deserves an axis" rule remains.

## Risks / Trade-offs

- A partial first or last month header can be narrow and truncate its name; the day numbers and the month boundary remain exact.
- A very short axis has little context around its work. That is the reader's data, not an invented calendar.
- The milestone flip is a threshold, not a measured label. It uses a generous label width so a long title still clears the edge; the title already truncates.
