# Proposal

## Why

- A parented item repeated its immediate parent twice in the Relationships tab: once as the last
  ancestor row of the **Rolls up to** chain and again as the **Parent** section below, which also
  carried the only **Change parent** control.

## What Changes

- A parented item shows its parent once, in the chain (inside **Roll up into** with an objective,
  else under **Rolls up to**).
- **Change parent** moves to that chain section's header and opens the parent picker inline
  beneath the chain; no separate **Parent** heading or parent card is drawn.
- Items with no parent keep the **Parent** section so they can add a parent, and a mapped root
  keeps its explanation and **Clear objective** there.

Out of scope: parent rules, candidate lists, the hierarchy chain rows, the Overview parent line,
or the card menu's **Set parent…**.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: a parented item names its parent once and edits it from the chain.

## Impact

- `src/components/ItemHierarchySections.tsx`, `src/components/ItemPanel.tsx`
- `e2e/initiative.spec.ts`, `e2e/hierarchy.spec.ts`, `e2e/drawer.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
