# Proposal

## Why

In the dashboard's nine-column Needs attention band, the **Late sub-task** tile label wrapped onto
two lines, pushing its count below the row and breaking the rhythm of the other tiles.

## What Changes

- Keep every Needs attention tile label on one line inside its tile, including **Late sub-task**, by
  tightening the tile's horizontal inset and icon gap at the nine-column width.
- Align every count on the same row across the band while keeping all nine tiles on one row and the
  three-per-row narrow layout unchanged.

Out of scope: renaming the signal, changing the counts or their rules, or the Today tiles.

## Capabilities

### Modified Capabilities

- `dashboard-health`: Needs attention tile labels stay on one line and their counts align.
