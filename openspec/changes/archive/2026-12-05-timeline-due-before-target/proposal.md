# Proposal

## Why

A due date and a target window can disagree. When the due date falls before the target end, the plan says the work will finish after the promise is due — a contradiction a reader should see without opening the item. The timeline already draws both dates, but they look the same whoever they fall.

## What Changes

- A due marker whose due date is before the target end (or before the only target date) gets the warning treatment: an amber ring on the marker and **due before target** in the frozen row.
- A due date on or after the target end keeps the ordinary rose marker and no note.
- A due-only item has no target to be early against, so it keeps the ordinary marker.
- The reading is derived. It does not change the due date, target window, status, rollup or section.

Out of scope: a health badge, a block on moving the card, a repair of either date, and a server or schema change.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `timeline`: a due marker and row that call out a promise before the target date.

## Impact

- `src/domain/timelineLayout.ts`
- `src/components/TimelineView.tsx`
- `src/domain/timelineLayout.test.ts`
- `e2e/timeline.spec.ts`
- `docs/using.md`, `openspec/specs/timeline/spec.md`
