# Proposal

## Why

Flow efficiency counts time in Active lanes since commitment — but a card sitting blocked in an Active lane currently counts as active time, inflating the figure with time nobody could work. Blocked time is waiting by another name and should read as such.

## What Changes

- Flow efficiency's numerator becomes **active and unblocked** time since commitment; blocked intervals inside Active lanes count as waiting (they remain in the denominator). Blocked time in a Queue lane changes nothing (already not active).
- Blocked spans travel with the flow record the same way moves do: derived from the card's log locally, and read from the server's board movements on an instance (which also starts selecting the lane kind its moves already stamp — remote moves silently lost it).

Out of scope: lead/cycle definitions (blocked time stays inside them, as today — only the efficiency share reclassifies it); blocked time in the stage segments.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `metrics`: flow efficiency is the unblocked Active share since commitment.

## Impact

- `src/domain/metrics.ts` — `BlockedSpan`, `blockedSpans` pairing, `FlowRecord.blocked`, efficiency excluding blocked overlap; `cardFlowReading` reuses the pairing.
- `server/workspace/history.ts` — movements select `to_lane_kind` and carry blocked/unblocked entries.
- `src/lib/history.ts`, `src/components/MetricsView.tsx`, `src/components/ItemPanel.tsx` — blocked spans merged and passed into the flow records.
- `docs/metrics.md` — the efficiency definition follows.
