# Proposal

## Why

A program dashboard's **Linked work** card showed an attention count per linked board, but that
count read the board's *initiatives* while the linked team board's own **Needs attention** band
reads its *cards*. The same board could therefore say `2 need attention` on the program and show
eight items on its own dashboard. Choosing the linked card also opens the board itself, where that
count has no context.

## What Changes

- **Linked work** cards on a program dashboard keep the board name, open count and derived status
  counts, and no longer show how many items need attention.
- Update browser coverage and the dashboard-health spec.

Out of scope: changing what a board's own Needs attention band reads, or changing the linked
attention list on the program dashboard.
