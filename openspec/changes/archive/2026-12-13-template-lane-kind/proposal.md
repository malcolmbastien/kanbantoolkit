# Proposal

## Why

Board lanes can be marked Queue or Active, but board templates cannot — so a board made from a template starts with every lane Active, and the queue marking that makes flow efficiency mean something has to be redone on every board the template spawns. Templates are where a team's board shape is defined once; the mark belongs there with the rest of the design.

Adding the mark to templates also forces the inheritance question to be answered in one place: parent and child lanes can each carry a kind, and the readings must say, for every combination, which one counts.

## What Changes

- A template lane may be marked Queue or Active in the same lane settings popover, on cards flows only. The mark persists with the template (migration `0058`), a board made from the template carries the template's marks onto its lanes, and a board saved as a template carries its marks back.
- Inheritance is **dynamic**, the way stage already inherits: a lane's effective kind is its own mark when set, else the nearest marked ancestor's, else Active. Splits and additions therefore read their parent's mark without copying it — marking a parent Queue queues its unmarked cells, marking one cell Active exempts only that cell, and re-marking the parent re-reads on every unmarked descendant. (The first cut copied the mark onto split children at split time; that made the answer depend on whether the parent was marked before or after the split, so the copy goes away and the walk is the one rule.)
- The template editor shows the queue mark in a lane's header when its effective kind is Queue, as the board does.

Out of scope: stamping kinds onto moves already recorded (they read Active, the default, as before); offering the mark on initiatives-flow template lanes.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: template lanes carry the Queue/Active mark through the same lane settings; a board made from a template inherits the template's marks; effective kind is the nearest marked ancestor's, dynamically.

## Impact

- `src/domain/types.ts` — `TemplateLane.kind`.
- `src/domain/template.ts` — `templateSetLaneKind` (refusing initiatives flows), `effectiveTemplateLaneKind`, kind through the slim bridge.
- `src/domain/lanes.ts` — split/add/insert no longer copy the mark; the ancestor walk is the inheritance.
- `src/domain/board.ts` — `lanesFromTemplate` and `templateFromBoard` carry the mark.
- `server/` — migration `0058_template_lane_kind.sql`, schema 58, template-lane read/write/validate/canonical.
- `src/components/TemplateEditor.tsx` — the option and the header mark.
- `docs/metrics.md`, `docs/data-model-v2.md`, `AGENTS.md` — the mark on templates, the dynamic inheritance.
