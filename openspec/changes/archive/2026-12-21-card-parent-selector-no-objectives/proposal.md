# Proposal

## Why

- Cards cannot serve an objective, so showing Objective options in a card's Parent selector adds
  irrelevant choices even when disabled.

## What Changes

- A card's Overview Parent selector lists only initiatives and **No parent**; it omits the
  Objectives group entirely.
- An initiative's selector keeps both Objectives and Initiatives.

Out of scope: parent/objective rules, initiative selections, mapped-root disabling of initiatives.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: card Parent selectors omit objectives.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`, `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
