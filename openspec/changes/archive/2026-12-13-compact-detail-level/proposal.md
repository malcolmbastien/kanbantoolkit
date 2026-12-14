# Proposal

## Why

On a laptop screen the board dial offers two steps that are far apart: **Summary** is a card of
about 76 px with a header band, a title and a footer, and **Mini** is a bare colour tile with no
words. A reader who wants to see most of a board and still read what each card is about has
nothing in between. Empty cells of the initiatives flow also keep a 96 px floor at every level, so
a program board spends its height on air.

## What Changes

- The board's Detail dial gains a level, **Compact**, between Mini and Summary: one line per card
  with the type's colour, the title, a marker for blocked or a warning, the due day and the first
  person. Everything the card knows stays one press or one hover away.
- A Compact card is a row in the column's list, like Summary and Full, not a tile in a wrapped
  grid: dropping a card and the order of a cell work as they do there.
- At Compact detail the empty cells of the initiatives flow give back their floor height.
- Design mode still draws Full and disables the dial.
- The dial's behaviour is written down for the first time, with the new level in it.

Out of scope: changing the default level (a board nobody has chosen for still opens at Full),
any new field on a card, the Timeline and the dashboards, and the Mini tile itself.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: the board's level of detail, with Compact, and which levels list criteria and a
  checklist.
- `card-alerts`: a blocked card and a warning's reasons at Compact detail.

## Impact

- `src/domain/boardDetail.ts`, `src/components/{Card,DetailDial,BoardSummary,BoundaryWorkflow,BoardCanvas}.tsx`,
  `src/components/board/LaneBox.tsx`
- A stored level is a string in the browser cache; no persisted shape changes and no migration is
  needed, since an unknown value already falls back to Full.
