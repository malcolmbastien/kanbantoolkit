# Proposal

## Why

On the Mini tile the exit-criteria dot shared the warning-marker language (amber/red dots outside the
tile), so a cell's checklist requirement looked like a card health warning. Full, Summary and
Compact already carry the reading; Mini should not.

## What Changes

- Remove the exit-criteria marker from the Mini tile; Mini keeps the counts in its accessible name
  and hover/focus reading layer, and no `data-card-marker="exit-criteria"` is drawn.
- Full's checklist below the footer, Summary's and Compact's chips, the amber/emerald reading and
  the no-criteria absent rule stay as they are.

Out of scope: removing the Mini hover reading, or changing the blocked/warning markers Mini still
draws.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: the Mini tile carries no exit-criteria marker.

## Impact

- `src/components/Card.tsx`, `src/components/Card.test.ts`, `e2e/exit-criteria.spec.ts`
- `docs/{using,reading-a-board,data-model-v2}.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
