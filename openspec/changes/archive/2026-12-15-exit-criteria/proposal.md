# Proposal

## Why

A team writes down what a card must meet before it leaves a cell. The model already carries a lane's
kind as a label; what is still missing is a cell's list of exit criteria and a card's ticks against
them, so a team can see the checks it asks of work without holding a card back.

## What Changes

- A cell may list exit criteria, at most 50, each a line of at most 2,000 characters.
- A card may carry ticks on criteria, at most 500, one per criterion. A tick stays on the card when
  it leaves the cell.
- Lane settings offer a list of criteria to add, rename and remove; the card drawer shows an
  "Exit criteria" section with a checkbox per criterion of the cell the card sits in on the open
  board, and no section when the cell has none.
- The server stores both (migration 60), keeps only criteria with an id and a text (each id once),
  slices ceilings, and validates a card's ticks.
- A copied flow, duplicated lane and duplicated board give the copy's criteria their own ids.

Out of scope: refusing or holding a move, a warning for open criteria, and carrying exit criteria
into board templates.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a cell may list exit criteria, and a card may carry ticks on them.

## Impact

- `migrations/0060_exit_criteria.sql`, `server/workspace/{validate,write,structure,read,schema}.ts`, `server/events.ts`
- `src/domain/{types,exitCriteria,flows,board}.ts`, `src/store.ts`, `src/components/{LaneSettings,ItemPanel}.tsx`, `src/components/BoardCanvas.tsx`, `src/components/board/LaneBox.tsx`
- `docs/data-model-v2.md`
