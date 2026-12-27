# Proposal

## Why

The mapped initiative row counted health rules as warnings (showing "4 warnings") while the
expanded rollup showed six specific issues with warnings, so the number disagreed with what a
reader could count. The expanded rollup heading also repeated progress information beside "Issue
rollup", and the red Health warnings callout in the focused detail repeated warnings already shown
on the rail and mapped initiative rows.

## What Changes

- Count the mapped initiative row's warnings from the warning findings the expanded rollup shows:
  each specific warning issue plus any general finding that names no issue. The row's `N warnings`
  now matches the rollup contents.
- Remove the done-of-total count beside the **Issue rollup** heading; the heading is simply **Issue
  rollup**.
- Remove the focused detail's warning callout card; warnings remain on the rail and mapped
  initiative rows/rollups.
- Update unit and browser tests, guides, AGENTS and the spec; archive and validate.

Out of scope: the warning rules, the rail's own health/progress reading, and the expanded issue
links and **Open in board** actions.
