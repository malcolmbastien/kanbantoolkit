# Design

The shell's existing `mousedown` rule dismisses the open card drawer when a press lands outside
cards, controls and panels. Extend its early return to include `showFilters` and
`showBoardActivity`, exempt the filters and activity panels as press targets, and close the open
drawer in the same precedence the shell uses to render it: filters, then activity, then card.
Handheld boards keep the existing guard: their panel covers the board and the board is unreachable.
