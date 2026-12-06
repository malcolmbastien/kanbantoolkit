# Design

## Context

The Program timeline is a depth-first list of rows: a header, the top-level initiative, then children indented by depth. `TimelineLabelRow` already knows each row’s depth; the rows arrive in document order, so the next row’s depth says whether an ancestor’s subtree continues. The item already carries target dates and a due date; the decomposition supplies the descendants.

## Goals / Non-Goals

**Goals:**

- Make the parent-child relationship readable without counting indentation.
- Show the span the dated work below covers, beside the initiative’s own dates.
- Keep every value derived and every boundary honest.

**Non-Goals:**

- Drawing lines between bars in the date axis.
- Writing a derived date onto an initiative.
- Turning a card or an initiative into a new status.

## Decisions

- **Guides live in the frozen column.** The date axis is about time; hierarchy is about the list. A trunk at each depth, with a branch to the child’s dot, ties the rows without drawing over the work. The next row’s depth tells the guide whether it continues or stops at the current row’s centre.
- **One child window per item, computed once.** `childWindowsOf` walks the decomposition depth-first and memoises the union of each child’s own dated span and its descendants’ windows. A due date counts, because the timeline already treats it as a key date. An archived branch is skipped whole.
- **The child window is a range, not a replacement.** When the initiative has its own dates, they remain the solid bar; the child window is a dashed line on the same row, hidden under the bar where it agrees and visible where it reaches beyond it.
- **A derived bar only when there is nothing of the initiative’s own.** `placeEntry` falls back to the child window when target dates and due date are all absent. The bar is marked `derived`, drawn dashed, and the row says **rolled up from children**. This is why an otherwise undated initiative can leave the tray without inventing a date.
- **No new persisted field.** The child window is an answer computed from the graph on every read; a schema or `PERSIST_VERSION` change would turn a reading into state.

## Risks / Trade-offs

- A long lane with many children adds guide lines; they are one pixel and sit in the label column, not over the chart.
- A child window entirely inside the initiative’s own bar shows only as words. That is honest: there is no wider span to draw.
- A very deep tree indents the names further. The label column is wider than it was, and the title truncates with the full text in the row’s title.
