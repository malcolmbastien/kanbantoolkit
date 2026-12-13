# Design

## Context

`TimelineBar.dueBeforeTarget` already carries the reading: a due date earlier than the target end, or earlier than the only target date. `TimelineView` uses it for the amber ring on the due marker and for the **due before target** words in the frozen row. The block itself stays in its stage colour, so the warning is easy to miss when scanning the chart.

## Goals / Non-Goals

**Goals:**

- Make the promised-before-plan card read as warned from its block, without opening its row.
- Keep the stage colour: the bar still says what the work below is doing.
- Carry the reading in the block's accessible name and tooltip, so the accent is never the only statement.

**Non-Goals:**

- Changing the early condition, the due marker, or the row's existing words.
- Adding a warning to a due-only item, which has no target to be early against.

## Decisions

- **An inset amber ring, not a fill.** Replacing the bar's stage colour would make the warning compete with the fact the bar exists to carry. A two-pixel amber ring inside the bar adds the warning while leaving the bucket readable, at every zoom and on a bar of any width.
- **Milestones wear the same ring.** A target milestone can be promised before its day too; the same accent keeps one reading across both shapes. The due marker keeps its own amber ring.
- **The date line takes the warning tone.** The row already says **due before target**; reading the whole line in amber makes the sentence part of the row rather than a stray phrase beside grey dates.
- **Words travel with the accent.** The tooltip and accessible label gain **due before target**, so a screen reader and a hover read the same fact the ring shows.

## Risks / Trade-offs

- A ring around a bar is less loud than a fill. The row text and tooltip repeat it, and the due marker's own ring stays.
- A very short bar shows mostly ring. Its title truncates as before, and the row still names the dates and the warning.
