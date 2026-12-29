# Proposal

## Why

After Discovery became its own board flow, each delivery cards flow has three top-level columns
instead of four, but the dashboard's Time in column grid still reserved four cells and left a
blank tinted cell in every cards flow. The dashboard also showed nothing about the Discovery flow
that now sits beside delivery.

## What Changes

- **Time in column fills every row.** Each flow's cells follow its own top-level column count, so
  the three Committed / In Progress / Done columns fill the row with no empty filler cell.
- **Discovery joins Time in column.** A team dashboard lists its Discovery flow first with Ideas,
  Explore and Ready to commit counts and ages, plus a concise Discovery summary of open options,
  options ready to commit and the oldest option.
- **The rest of the dashboard stays delivery-only.** The Initiatives table, Needs attention,
  health and delivery rollups still ignore discovery options; no existing dashboard section is
  rearranged.

## Capabilities

### Modified Capabilities

- `dashboard-health`: team Time in column reads Discovery and card flows with one cell per column.
- `discovery-flow`: dashboard Time in column shows Discovery shape separately from delivery tables.
