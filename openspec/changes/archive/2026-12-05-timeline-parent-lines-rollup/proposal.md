# Proposal

## Why

A Program timeline groups work under a top-level initiative, but the relationship is carried only by indentation; on a long lane the eye has to remember which parent a row belongs to. And an initiative's own target window can say less than the work below it: the earliest child can start earlier, or the last child can finish later, with nothing on the timeline saying so.

## What Changes

- Draw tree guides in the frozen column: a trunk descends from a parent's dot through its descendants, with a short branch into each child. The guides stop at the last descendant and disappear with a collapsed lane.
- Derive each initiative's **child window** from its dated descendants: the earliest start and the latest end, counting target dates and due dates.
- When the initiative has its own dates, keep its solid bar and show the child window as a dashed range on the same row, so a wider plan below it is visible.
- When the initiative has no dates of its own but has dated work below, draw the child window as a dashed bar and label it **rolled up from children**. It is placed rather than left in the unscheduled tray.
- Derive everything on read; do not change an item's own dates, status, rollup or section, and do not persist a new field.

Out of scope: connecting bars across the date axis with lines, a stored rolled-up date, auto-filling an initiative's target window, and changing which due dates or target dates count as work.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `timeline`: parent-child guides and the child-derived range.

## Impact

- `src/domain/timelineWindows.ts` (new)
- `src/domain/timelineLayout.ts`
- `src/components/TimelineView.tsx`
- `src/domain/timelineWindows.test.ts`, `src/domain/timelineLayout.test.ts`
- `e2e/timeline.spec.ts`
- `docs/using.md`, `docs/board-types.md`, `openspec/specs/timeline/spec.md`
