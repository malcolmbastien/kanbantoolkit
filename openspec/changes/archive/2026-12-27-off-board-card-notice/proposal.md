# Proposal

## Why

A card can be opened in the side drawer from another board or from another view. The only clue
was a small board chip above the title, so a person could edit a card without realising it was not
on the page they were looking at. Activating **Connections** on that card appeared to do nothing,
because the current board does not hold the card whose connections were scoped.

## What Changes

- Add a full-width notice under the drawer title when the card is on another board or the drawer
  is open away from a board. It names the card's board and the viewed board when they differ, says
  edits still change the card there, and offers an **Open on** action. The board chip stays in the
  utility row.
- Make **Connections** on an off-board/away-from-board card switch to the card's own board in the
  board view, keep the drawer open and turn the connections lens on there; its tooltip says so.
  On the card's own board it keeps its toggle behaviour.

Out of scope: changing which connected items are drawn by the connection lens.
