# Proposal

## Why

An initiative's continuous progress bar shows the done share but hides how many work items sit
below it. A row of discrete dashes — one per delivery item — makes the initiative's size legible
at a glance while keeping the same stage distribution, percentage and accessible counts.

## What Changes

- Give `StageProgressBar` a discrete mode that draws one separated, equal-width dash per delivery
  item, grouped Done → In Progress → Committed (and legacy Backlog) in the unified stage palette.
- Use the discrete mode on initiative card faces at **Full** and **Summary**; keep the continuous
  stage-share bar in the drawer's **Progress below**, the objective rail and other readings.
- Keep the existing title, accessible label, percentage, cards pill and stage colours unchanged.
- Update unit/browser tests, guide docs, AGENTS and the board-model capability spec.

Out of scope: changing initiative rollup semantics, card sizes at other detail levels, or the
continuous stage-share bar outside the board's initiative card faces.
