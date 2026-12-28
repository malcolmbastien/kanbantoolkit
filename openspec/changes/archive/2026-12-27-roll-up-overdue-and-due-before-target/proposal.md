# Proposal

## Why

A child initiative or card could be overdue or due before its target while its parent initiative
showed no warnings. Those promises should roll up so the outcome that contains the work sees them.

## What Changes

- Add work-below health flags `overdue` (risk) and `dueBeforeTarget` (watch) to `initiativeHealth`,
  counted over open descendants and naming the item and dates when there is one.
- Expose them in the initiative drawer, dashboard Health column and portfolio issue readings.
- Do not repeat a card's own overdue or due-before-target warning under its parent initiative.

Out of scope: changing the underlying due-date or promise-before-plan rules and attention tiles.
