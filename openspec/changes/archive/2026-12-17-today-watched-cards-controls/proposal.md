# Proposal

## Why

Today's watched area should let a person see and manage the cards they follow, not only read
notifications. Its pulse cards were static, Upcoming did not say when work is planned to start, and
Watched updates still carried inbox unread controls instead of a plain activity feed.

## What Changes

- Add a **Watched cards** table listing every watched item with its card, board, column, planned
  start, due date and a **Stop watching** control; rows open the card on its board.
- Make **Watched updates** an activity feed for currently watched items only, without unread dots
  or **Mark all read**.
- Make the four pulse cards buttons that filter the **My work** list to matching assigned or
  watched work, with a clear active state and **Clear filter**.
- Show the planned start date (`targetStartDate`) on **Upcoming** rows and order that tab by it.

## Capabilities

### Modified Capabilities

- `workspace-today`: watched-card management, activity-only updates, pulse filtering and planned
  start dates.

## Impact

- `src/domain/today.ts`, `src/components/TodayView.tsx`, unit/E2E tests and docs/specs.
