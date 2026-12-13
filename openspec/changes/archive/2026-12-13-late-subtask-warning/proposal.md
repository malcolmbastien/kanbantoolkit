# Proposal

## Why

The lines inside a card are called **Checklist** in the drawer, but everything about them — the empty state ("No sub-tasks yet"), the foot's "2/4 sub-tasks", the guide's own sentence — already calls them sub-tasks. "Checklist" understates what they are: a line with a person and a due day is a piece of work someone owns, not a tick-box. The two names for one thing are a small confusion paid on every card.

The due day on a sub-task is also the only promise in the app that can pass silently. A card's own due date raises an Overdue warning on the card, in the drawer and in the dashboard's attention band; a sub-task's due day passing raises nothing anywhere — the row still reads as a plain date.

## What Changes

- **Sub-tasks** is the name everywhere a person reads it: the drawer's section heading, the card foot's title ("Sub-tasks: 2 of 4 done") and the guide's sentence. The stored field keeps its name — `checklist` is the persisted shape, the server's schema and the converter's report codes, and renaming identifiers nobody sees is a migration risk with no reader benefit.
- An **open sub-task past its due day warns**, the way the card's own missed due date does: a derived signal on the card that owns it — *N late sub-tasks*, risk tone — read in the drawer's warnings, on the card face, and in the dashboard's attention band and list. The sub-task's own row shows the late words ("3d overdue") in the warning colour instead of the bare date.
- A ticked sub-task never warns, however old its day; a sub-task with no due day says nothing. The warning is a reading only: it changes no status, rollup, WIP, filter or metric, and an initiative above the card is not flagged for it (the card owns its sub-tasks outright).

Out of scope: renaming the stored `checklist` field or any internal identifier; an initiative-health flag for late sub-tasks below; a due-soon warning for sub-tasks (only the missed day warns).

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: the lines inside a card are named **Sub-tasks** where a person reads them, and an open sub-task past its due day raises a warning on its card.

## Impact

- `src/domain/due.ts` — `lateSubtasks(item, now)`: the open entries past their day, read through the same `dueState` arithmetic every other due reading uses.
- `src/domain/attention.ts` — the `lateSubtask` signal, its count and its attention-band tile.
- `src/components/card/attention.ts` — the same mark on the card face, so Summary and Mini carry it too.
- `src/components/ItemPanel.tsx` — the section reads **Sub-tasks**; a late entry's day reads as the late words in the warning colour.
- `src/components/Card.tsx`, `src/components/card/CardFooter.tsx` — the foot's and the wide card's titles say Sub-tasks.
- `docs/using.md` — the guide's sentence follows.
- Tests: domain units for the signal; e2e for the renamed heading, the foot title and a seeded late sub-task warning in the drawer.
