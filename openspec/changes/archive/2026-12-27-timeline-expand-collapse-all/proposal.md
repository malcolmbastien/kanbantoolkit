# Proposal

## Why

The timeline's initiative groups start folded on a Team board and expanded on a Program board,
and a plan with many groups requires clicking each chevron to open or fold them all.

## What Changes

- Add **Expand all** and **Collapse all** buttons to the timeline controls.
- They set every visible initiative group with children — including synthetic grouping headings —
  expanded or collapsed, updating each header chevron.
- Each button is disabled when there is nothing to change; the state stays view-local and resets
  when the board changes.

Out of scope: persisting the expanded state in the URL or saved views.
