# Proposal

## Why

A team's Work map stopped at the edge of its own board. When its initiatives or cards wait on work
another team owns, the map hid the blocker and the people responsible for it, so the dependency
chain could not be read from the view meant to show who is working on what.

## What Changes

- Follow live upstream dependency links from a team's initiatives and the live delivery cards that
  roll up beneath them, transitively across boards, with a cycle guard.
- Represent each external blocker as its own read-only node carrying the work title, stage, owning
  board/team and kind, its assignees, or an **Unassigned** marker when nobody owns it. A same-board
  target stays local; completed, archived and closed links are excluded.
- Show external blockers and dependency edges in Map and List, search, the summary and legend, and
  a read-only blocker inspector showing team, owner, **Waits on** and **Required by** (including
  the local cards that wait through an initiative).
- Extend the pure Work map model and layout, update browser bubbling and browser tests, guide and
  the Work map capability spec.

## Capabilities

### Modified Capabilities

- `work-map`: team Work maps follow live cross-team dependency chains and read external blockers.

## Out of Scope

- Creating, editing, resolving or assigning external dependencies from the Work map.
- Showing dependencies of cards that have no local initiative ancestor on the board.
- A Program board's team-level Work map (covered by its own change).
