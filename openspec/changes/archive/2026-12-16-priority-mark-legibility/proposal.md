# Proposal

## Why

Priority marks on cards were drawn at 14px (11px on Mini) with a 2px stroke and 600-step tones.
On busy card headers the amber and rose chevrons in particular were easy to miss, so the judgement
was hard to read at a glance.

## What Changes

- Draw every card `PriorityBadge` at 16px with a 2.75 stroke width, and at 14px on the Mini tile;
  use the stronger 700-step tone for each priority (Urgent rose, High amber, Medium sky, Low slate).
- Keep the accessible name and title (`Priority: High`, `Priority: high`), and change no field,
  status, rollup, WIP or filter.

Out of scope: adding priority marks to the Compact row or changing the priority menu/filter icons'
proportions; their shared tone follows the stronger 700 steps.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a card's priority mark is larger, heavier and stronger-toned.

## Impact

- `src/components/PriorityBadge.tsx`, `src/components/Card.tsx`, new `src/components/PriorityBadge.test.ts`
- `docs/using.md`, `openspec/specs/board-model/spec.md`
