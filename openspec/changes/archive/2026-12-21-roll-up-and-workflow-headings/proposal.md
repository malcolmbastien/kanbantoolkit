# Proposal

## Why

- The Relationships table holding the objective and its parent chain was headed **Objective**,
  which read as if every row were an objective; the rows are everything the work rolls up into.
- Workflow band headers sat at the same type step as top-level column names; one step higher
  restores the hierarchy between a workflow and its columns.

## What Changes

- Rename the Relationships section heading from **Objective** to **Roll up into**. The objective
  row keeps its **Objective · period** label.
- Bump the workflow header title from `text-meta` to `text-body` (one step), with flow-name
  editing using the same size. Top-level columns stay `text-meta`, sub-columns `text-micro`.

Out of scope: changing row content, ordering or which items are listed.

## Capabilities

### Modified Capabilities

- `board-model`: workflow headers use the body type step above top-level columns.
- `initiative-hierarchy`: the combined Relationships table is headed **Roll up into**.

## Impact

- `src/components/WorkflowHeader.tsx`, `src/components/BoardView.tsx`,
  `src/components/ItemHierarchySections.tsx`
- `e2e/design.spec.ts`, `e2e/initiative.spec.ts`, `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `docs/board-types.md`, `docs/using.md`, `AGENTS.md`
