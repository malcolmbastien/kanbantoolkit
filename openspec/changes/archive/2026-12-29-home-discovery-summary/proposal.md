# Proposal

## Why

Workspace Home board cards read only delivery attention counts — open, blocked and waiting — because
discovery options are excluded from delivery readings. A board with live options in its discovery
flow therefore looks like it has no work there until a reader opens it.

## What Changes

- Add a compact **Discovery** count to the summary strip of a work board card when that board has
  live, non-archived options in its own discovery flow, with a small lightbulb mark and a tooltip
  breaking the count down by **Ideas**, **Explore** and **Ready to commit**.
- Keep discovery options out of the open, blocked and waiting counts, and show no Discovery count
  on boards with no live discovery options or on portfolio cards.
- Update browser and unit coverage, the guide and the board-home spec.

Out of scope: listing individual discovery options on Workspace Home, changing Delivery attention
rules, or adding discovery warnings to board cards.

## Capabilities

### Modified Capabilities

- `board-home`: work board cards also summarize live discovery options in the board's discovery
  flow.
