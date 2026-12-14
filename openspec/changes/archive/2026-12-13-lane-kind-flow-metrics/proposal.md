# Proposal

## Why

Flow efficiency today is stage-based: time In Progress over time since creation. That needs no marking, which was the right first cut — but it cannot tell a review queue inside In Progress from the work itself, and it lets backlog age dilute a team's delivery figures. The stage grain is fixed by the model; the queue/active distinction is a board-design fact only the team can mark. This change marks it, in the lane options where the board's other lane policy already lives, and re-bases the flow readings on commitment so backlog is measured as backlog rather than charged to the team's speed.

## What Changes

- A lane may be marked **Queue** or **Active** — two options, no third state: a lane with no mark set is Active. The mark is offered on cards-flow lanes in the lane settings (hidden on the initiatives flow, like WIP), splits inherit it, and a queue lane is marked in its header. It is a label for reading: it moves no card, holds no move, and gates nothing.
- The mark is stamped onto each move as it lands, beside the lane and stage the move already stamps, so flow history reads the kind the card actually sat in — a later re-mark does not rewrite past readings. Moves recorded before the stamp read as Active, the default.
- **Flow efficiency** becomes active time over total time *since commitment* (first exit from Backlog): time in Active lanes from commitment to Done/now, over that whole window. Uncommitted work has no efficiency; queued time after commitment counts against it.
- **Lead time** becomes committed → Done (today's cycle definition); **cycle time** becomes first entry to In Progress → Done. A card that never enters In Progress has no cycle figure.
- **Backlog health** is read separately on the Flow screen — how many cards sit in Backlog and how old they are (median and oldest) — beside, never inside, the delivery figures. Team speed (lead, cycle, throughput, efficiency) is read over committed and delivered work only.
- The Kanbanize converter stops dropping lane kinds: a column's flow type now maps onto the mark (activity → Active, queue → Queue) instead of being reported dropped.

Out of scope: exit criteria on lanes (the PR's other half of this group stays unbuilt); marking initiatives-flow lanes; changing throughput's definition (already delivered-only).

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a cards-flow lane may be Queue or Active, chosen in the lane settings; unset reads Active; the mark is stamped on moves.
- `metrics`: flow efficiency is the active share since commitment; lead is committed → done; cycle is In Progress → done; backlog health is read apart from delivery.

## Impact

- `src/domain/types.ts` — `LaneKind`, `Lane.kind`, `ItemLogEntry.toLaneKind`.
- `src/domain/lanes.ts` — the effective-kind reading; split/add inheritance; the set-kind rule.
- `src/store.ts` — move stamping and the lane-kind action.
- `server/` — migration `0057_lane_kind.sql`, schema 57, lane read/write/validate, move events carrying the kind.
- `src/components/LaneSettings.tsx`, `src/components/board/LaneBox.tsx` — the option and the header mark.
- `src/domain/metrics.ts` — committed-window efficiency, lead/cycle redefinitions, backlog health.
- `src/components/MetricsView.tsx`, `src/components/ItemPanel.tsx` — the Flow screen and drawer readings, glossary included.
- `migration/kanbanize/structure.ts` — flow types map onto the mark.
- `docs/metrics.md`, `docs/using.md`, `AGENTS.md` — the new definitions and the lane rule.
