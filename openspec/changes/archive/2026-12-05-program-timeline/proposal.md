# Proposal

## Why

A Program board coordinates outcomes, but its Timeline currently lays out only the board's own initiatives as a flat list. The plan below each top-level initiative — the nested initiatives and the team cards that carry it — is invisible, so a program manager cannot see when the work beneath an outcome is planned. The Program board is where that plan matters.

## What Changes

- On a Program board, the Timeline groups work under the board's top-level initiatives.
- Each group is a collapsible swimlane: the top-level initiative heads it with its own bar, and dated descendants (nested initiatives and cards) appear on indented rows beneath.
- A descendant from another board is included and names that board.
- Work with no target dates is not given an invented position: undated descendants are counted on the swimlane, and a wholly undated top-level initiative stays in the unscheduled tray.
- The board's data and the hierarchy are unchanged; this is a reading.
- Team and Portfolio timelines keep their current flat reading.

## Capabilities

### New Capabilities

- `timeline`: how a Program board reads the plan below its top-level initiatives.

### Modified Capabilities

_None._

## Impact

- `src/domain/programTimeline.ts` (new)
- `src/domain/timelineLayout.ts`
- `src/components/TimelineView.tsx`
- `docs/using.md`, `docs/board-types.md`
- `src/domain/programTimeline.test.ts`, `src/domain/timelineLayout.test.ts`, `e2e/timeline.spec.ts`
