# Proposal

## Why

"Viewed from …" is unnatural copy, and an off-board card reaches the drawer in different ways:
through a program board's linked workflow, as an external dependency in the boundary band, from
another board that does not show it, or away from a board view. One generic sentence blurred
those cases.

## What Changes

- Add a pure `offBoardContext` reader that classifies the drawer's off-board context as `linked`,
  `boundary`, `not-shown` or `away`.
- Adapt the notice's short detail copy to the context, always saying edits here still change the
  card on its own board and never saying "Viewed from".
- Expose the context on `data-panel-offboard-context` for reading and coverage.

Out of scope: changing the notice's title, Open on action, or where the drawer opens.
