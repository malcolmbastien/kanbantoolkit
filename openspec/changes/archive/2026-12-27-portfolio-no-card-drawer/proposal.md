# Proposal

## Why

Opening a card side drawer from the portfolio board pulled focus away from the objectives and
mapped initiatives being read. The portfolio should stay a reading surface and let the reader go
to an initiative's own board when they choose to.

## What Changes

- Remove the card side drawer from the portfolio board: `App` renders no `ItemPanel` while the
  current board is a portfolio.
- Make mapped-initiative and warning-issue titles static text; the mapped initiative's board
  origin becomes a navigation button and the issue's **Open in board** remains the way to the
  origin board. Right-click still opens the card menu.
- Update e2e coverage, guides, AGENTS and the initiative-hierarchy spec.

Out of scope: drawers on team and program boards, and the card context menu actions.
