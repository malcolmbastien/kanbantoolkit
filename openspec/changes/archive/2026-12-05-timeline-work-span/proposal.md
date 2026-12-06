# Proposal

## Why

The timeline axis is drawn from the first day of the earliest month to the last day of the latest month. A board whose first work starts on 25 September therefore opens with 24 blank days before it; at the wide zoom that is a whole screen with no initiative on it. At the other end, a milestone on the final day puts its label past the last month column, off the grid that explains it.

## What Changes

- Start the axis on the earliest dated work, not the first of its month.
- End the axis on the latest dated work, not the end of its month.
- Clip the first and last month bands to the days inside the span, so the headers and the day grid still line up.
- Flip a milestone's label to the left of its marker when there is no room to the right, keeping the last item inside the month grid.
- Keep the empty-board axis on the current month, because there is no work to span.

Out of scope: changing which dates place an item, adding drag-to-reschedule, changing the today marker's rules, or persisting a scroll position.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `timeline`: the axis spans the work's own dates, and an edge milestone labels itself inward.

## Impact

- `src/domain/timelineLayout.ts`
- `src/components/TimelineView.tsx`
- `src/domain/timelineLayout.test.ts`
- `e2e/timeline.spec.ts`
- `docs/using.md`, `openspec/specs/timeline/spec.md`
