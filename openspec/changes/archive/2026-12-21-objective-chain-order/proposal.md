# Proposal

## Why

The objective card and the chain of initiatives rolling up to it read as one story: “Grow
activation” is served by that chain. Putting **Parent** between them breaks the visual link, so
the chain sits away from the objective it belongs to.

## What Changes

- In the Relationships tab, **Rolls up to** moves directly beneath the **Objective** card and
  above **Parent**. A reader sees the objective first, then the chain that delivers it, then the
  immediate parent they can change.
- An item with no Objective still reads **Rolls up to** above **Parent**; an item with no parent
  chain continues to omit **Rolls up to**.

Out of scope: changing what appears in any section, or changing parent/objective rules.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: the Relationships tab orders Objective → Rolls up to → Parent.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/initiative.spec.ts`
- `docs/reading-a-board.md`, `docs/board-types.md`, `AGENTS.md`
