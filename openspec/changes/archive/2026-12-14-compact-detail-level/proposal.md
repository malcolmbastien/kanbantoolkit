# Proposal

## Why

Mini loses a card's title, and Summary takes several lines per card, so a busy board scrolls to compare columns. A level between them — one line per card, keeping the title and the signals that matter — lets a long column be read at a glance while still being a card that opens, drags and takes its menu.

## What Changes

- The Detail dial gains **Compact** between **Mini** and **Summary**: one line per card with a type-coloured left edge, the truncated title, the blocked badge or warning triangle, an initiative's percentage, the due chip (words shown where the row is wide) and the first person with a `+N` count.
- The whole reading — type, parent, people, open dependencies and warning reasons — is the row's accessible name and tooltip, as Mini's tile is. The row is a container, so long titles truncate instead of widening a column.
- Compact cards keep the existing behaviour: click opens the drawer, drag moves them, the context menu opens, selection shows, and the choice is remembered per board. Design mode still draws Full and disables the dial. Empty cells and card gaps use a lower compact floor.
- External dependency cards get a compact row too, and boundary cards follow the dial.

Out of scope: dark mode and phone navigation from PR #11; any new persisted field.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `card-alerts`: Compact joins the detail levels, with blocked superseding its warning marker and its reasons in the reading.

## Impact

- `src/domain/boardDetail.ts` — the `compact` level, label and hint.
- `src/index.css` — compact tokens (`compact-row`, `cell-floor-tight`, `card-gap-tight`).
- `src/components/Card.tsx`, `src/components/DueChip.tsx` — the compact row and a hideable due label.
- `src/components/DropColumn.tsx`, `src/components/board/LaneBox.tsx`, `src/components/BoardSummary.tsx`, `src/components/BoundaryWorkflow.tsx` — compact gaps and floors, boundary compact card.
- Docs: `docs/reading-a-board.md`, `docs/using.md`.
