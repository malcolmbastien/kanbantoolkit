# Proposal

## Why

A Program timeline now shows the plan below its top-level initiatives, but its controls hide the zoom steps behind a plus and a minus and leave the reader to find today by scrolling. A due date — the one day the work is promised for — is invisible unless it happens to coincide with a target date. The frozen side panel also names too little about the initiative it heads: a reader has to open the item to learn its board, status, type or how much work sits below it.

## What Changes

- Replace the plus/minus zoom buttons with a segmented switch that shows every step at once.
- Add a **Today** action that scrolls the axis to the today marker, and open a board's timeline centered on today when today lies in the axis.
- Mark an item's due date on its row as a rose diamond, name it in the frozen column, and place an item with only a due date at that day. A due date outside the target window widens the axis.
- Enrich the frozen column: board, status, target/due dates, card type, progress, and for a top-level swimlane how many items sit below it and how many have no date. The top-level heading is the leftmost label; descendants indent to its right.
- Keep the timeline read-only and keep the flat reading for Team and Portfolio boards.

Out of scope: editing a due date from the timeline, drag-to-reschedule, changing due-date semantics, persisting the zoom or the Today position, and widening the axis to a today that lies outside all dated work.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `timeline`: the controls, the today position, due-date marks, and the information carried by the frozen column.

## Impact

- `src/domain/timelineLayout.ts`
- `src/domain/programTimeline.ts`
- `src/components/TimelineView.tsx`
- `src/domain/timelineLayout.test.ts`, `src/domain/programTimeline.test.ts`
- `e2e/timeline.spec.ts`, `e2e/a11y.spec.ts`
- `docs/using.md`, `openspec/specs/timeline/spec.md`
