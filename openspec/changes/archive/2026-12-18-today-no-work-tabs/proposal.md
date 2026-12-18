# Proposal

## Why

The Today view's My work card carried a second tab row — Upcoming, Overdue and Completed — above its
signal tiles. The tiles already narrow the review table, so the tab row was redundant chrome that
made the card taller and split the list into buckets.

## What Changes

- Remove the Upcoming / Overdue / Completed tab row from Today's My work card.
- The Items to review table underneath lists all open assigned work, ordered by planned start with
  undated work last; resolved work is not listed. The four signal tiles remain the only narrowing
  control, with Clear filter restoring the full open-work list.
- The summary strip names the open-work list or the active signal filter.

## Capabilities

### Modified Capabilities

- `workspace-today`: Today's My work drops the group-tab row and shows open assigned work in one
  ordered review table narrowed by its signal tiles.

## Impact

- `src/components/TodayView.tsx`, `src/domain/today.ts`
- `e2e/today.spec.ts`, `docs/using.md`
- `openspec/specs/workspace-today/spec.md`
