# Proposal

## Why

The objective card and the chain of initiatives under it read as one table: “Grow activation”
is served by the work rolling up from the root initiative below. Two separate rounded panels and
headings still split one relationship in two.

## What Changes

- Combine the objective row and the **Rolls up to** chain rows into one rounded table inside the
  **Objective** section: the indigo target objective row on top, the chain rows directly beneath
  it in the same container.
- When an item has no objective, its parent chain remains a standalone **Rolls up to** table.
- **Parent** follows the combined or standalone chain.

Out of scope: changing objective attribution, editable picker behaviour or the rows' actions.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: the connected objective and its rollup chain share one table.

## Impact

- `src/components/ItemHierarchySections.tsx`, `src/components/ItemPanel.tsx`
- `e2e/initiative.spec.ts`, `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `docs/board-types.md`, `docs/using.md`, `AGENTS.md`
