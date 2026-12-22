# Proposal

## Why

- The horizontally scrolling warning strip had no padding of its own, so its scrollport clipped
  the top and bottom of the chips' rings and rounded ends.

## What Changes

- Give the warning strip padding on every side while pulling its margins back, so it creates a
  clipped-free scrollport without shifting the chips from their alignment.
- Keep the strip on one row and the scrollbar gutter stable.

Out of scope: chunk labels, expansion content and scrollbar behavior.

## Capabilities

### Modified Capabilities

- `card-alerts`: warning chips keep their full rings inside the scrolling strip.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/initiative.spec.ts`
- `AGENTS.md`
