# Proposal

## Why

Mapped initiatives on a portfolio objective are currently filed under four status groups (In
Progress, Not Started, Backlog, Done), which makes the status bucket the organizing unit and
scatters each initiative's rolled-up work across headings. One row per initiative makes the
initiative the organizing unit: its stage is a badge on its own row, and expanding the row shows
the rolled-up issues beneath it.

## What Changes

- Replace the stage-grouped status sections in the focused objective detail with one row per
  mapped initiative, ordered by stage reading order while preserving mapped order within a stage.
- Each row shows the initiative's stage badge, title, board origin, bounded progress bar and
  percentage, derived status reading (rolled-up issue count, on schedule, scheduled, in backlog,
  unassigned or completed date) and assignee faces or an unassigned mark.
- Clicking a row or its chevron expands an **Issue rollup** with done-of-total, the band and board
  origin, and plain-English health findings (or **No rolled-up issues**); the title still opens
  the item and right-click still opens the card menu.
- Add pure `objectiveInitiativeRows` / `objectiveInitiativeStatus` readings in
  `src/domain/portfolio.ts`, unit tests, browser coverage, guides, AGENTS and the spec; archive and
  validate.

Out of scope: changing objective readings, mapping behaviour, health rules, period records or
the rail/focused-detail layout.
