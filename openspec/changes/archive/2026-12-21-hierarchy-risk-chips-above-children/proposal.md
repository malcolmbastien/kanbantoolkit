# Proposal

## Why

A risk chip under **Progress below** filters the list in **Breaks down into**, but **Planned
dates** sat between them, breaking the visual link between the chip and the cards it acts on.

## What Changes

- **Breaks down into** follows the risk chips under **Progress below** directly.
- **Planned dates** moves after **Breaks down into**, before **Dependencies**.

Out of scope: changing how risk chips narrow the child list, or the contents of either section.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: risk chips sit immediately above the child list they narrow.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
