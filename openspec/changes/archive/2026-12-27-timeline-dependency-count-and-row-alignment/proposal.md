# Proposal

## Why

The Dependencies button could be toggled when no dependency line was drawable in the current
view, leaving the reader with an apparently empty toggle. Separately, top-level initiative rows in
the frozen label column shifted left when they had no expandable children, breaking the scan line
down the initiatives list.

## What Changes

- Show the count of currently drawable dependency lines on the Dependencies toggle, and disable it
  without showing the legend when that count is zero.
- Give every top-level initiative heading the same left inset whether or not it has an expand
  control, so names and dots align down the column.

Out of scope: linking behaviour, collapse behaviour and dependency line routing.
