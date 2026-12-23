# Proposal

## Why

A Summary card with no due date, exit criteria or assigned people drew its footer container anyway,
leaving an empty ruled band under the title. It made a sparse card look unfinished and added height
with nothing to read.

## What Changes

- Draw the Summary footer band only when it holds a due date, an exit-criteria chip or people.
- Let a bare Summary card end at its title row.

Out of scope: Full, Compact and Mini card layouts, and changing what a Summary card keeps or drops.

## Capabilities

### Modified Capabilities

- `board-model`: a Summary card draws no empty footer band.

## Impact

- `src/components/Card.tsx`
- `src/components/Card.test.ts`, `e2e/detail.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`
