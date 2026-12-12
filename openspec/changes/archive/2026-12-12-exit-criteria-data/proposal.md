# Proposal

## Why

A team writes down what a card must meet before it leaves a cell, and whether a cell is where work
waits or where it is done. An import from another board tool carries both, together with the ticks
on each card, and they need somewhere to live first. Holding a card back until the criteria are met
is a later step; this change only records and shows them.

## What Changes

- A cell may be marked as a queue or an activity. A queue shows a small hourglass in its header.
- A cell may list exit criteria, at most 50, each a line of at most 2,000 characters.
- A card may carry ticks on criteria, at most 500, one per criterion. A tick stays on the card when
  it leaves the cell.
- Lane settings offer the kind and a list of criteria to add, rename and remove. The card drawer
  shows an "Exit criteria" section with a checkbox per criterion of the cell the card sits in on the
  open board, and no section when the cell has none.
- The server stores all three (migration 55), drops a kind that is not `queue` or `activity`, and
  keeps from the criteria only entries with an id and a text, each id once.

Out of scope: refusing or holding a move, a warning for open criteria, and carrying kind and
criteria into board templates.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a cell may carry a kind and exit criteria, and a card may carry ticks on them.

## Impact

- `migrations/0055_lane_kind_exit_criteria.sql`, `server/workspace/{validate,write,structure,read,schema}.ts`, `server/events.ts`
- `src/domain/{types,exitCriteria,flows}.ts`, `src/store.ts`, `src/components/{LaneSettings,ItemPanel}.tsx`, `src/components/board/LaneBox.tsx`, `src/components/BoardCanvas.tsx`
- `docs/data-model-v2.md`
