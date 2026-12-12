# Proposal

## Why

A checklist point is a line and a tick. Teams hand a card's sub-tasks to different people with their
own days, and a ticked point cannot say when it was ticked. An import from another board tool also
carries these details, and they need somewhere to live first.

## What Changes

- A checklist point may carry a person, a due day and the time it was ticked. All three are optional.
- Ticking a point records the time; unticking it removes the time.
- The card drawer shows a point's person (initials) and day, and a small menu on the point sets or
  clears them.
- The server stores the three values in `item_checklist` (migration 53) and drops a due date that is
  not a day.

Out of scope: reminders or notifications for a point's due day, and showing points in My work or
the filters.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a checklist point may name a person, a day and a time.

## Impact

- `migrations/0053_checklist_details.sql`, `server/workspace/{validate,write,read,schema}.ts`
- `src/domain/{types,derive}.ts`, `src/store.ts`, `src/components/ItemPanel.tsx`
- `docs/data-model-v2.md`
