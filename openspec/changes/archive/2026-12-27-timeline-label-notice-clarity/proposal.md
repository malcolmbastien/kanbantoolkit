# Proposal

## Why

Three Timeline details add noise or misread the reader's place:

- A card opened on its own board's Timeline showed an off-board notice saying it was "opened away
  from a board", even though it belongs to the board being read.
- Hidden or off-screen dependencies were announced by a wide banner whose heading was longer than
  the links it contained.
- The frozen initiative column repeated the viewed board's name, showed `0%` on every card, crammed
  child ranges into the row, and labelled a single-day target with the unexplained word
  **Milestone**.

## What Changes

- Suppress the off-board notice on a Timeline of the card's own board while keeping the card
  editable; cross-board cards keep their notice and read-only state.
- Replace the hidden-dependency banner with a compact count toggle that appears only when hidden or
  off-screen dependencies exist and expands to the existing notice buttons.
- Simplify the frozen Timeline column: omit the viewed board's own name, show progress only on
  initiatives, keep non-derived child ranges in the tooltip, and read a single-day target as its
  date without a **Milestone** label. The date editor action reads **Single-day target**.

Out of scope: schedule arithmetic, dependency truth, filtering, grouping and the Timeline URL
reading.
