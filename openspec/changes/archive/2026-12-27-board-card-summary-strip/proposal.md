# Proposal

## Why

Workspace Home board cards carried their open, blocked and waiting counts as one plain text line.
A quieter, better-shaped summary helps a reader picture what sits behind each board without
opening it.

## What Changes

- Give each board card a subtle summary strip: small marks beside the open, blocked and waiting
  counts, with blocked and waiting shown only when present.
- Keep the strip muted so the cards remain browsable rather than turning into dashboards.
- Show **Nothing open** on a quiet board without inventing warnings.
- Update browser coverage, the guide and the board-home spec.

Out of scope: progress bars, charts, new stored readings or extra attention signals.

## Capabilities

### Modified Capabilities

- `board-home`: board card summaries use a quiet styled strip of open, blocked and waiting counts.
