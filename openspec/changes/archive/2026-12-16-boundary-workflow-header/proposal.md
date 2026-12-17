# Proposal

## Why

Every workflow header shared the same neutral shelf, so the **Dependencies from other boards**
workflow looked like just another board flow even though it is a read-only lens over work on other
boards. A distinct ground makes that unique role visible at a glance.

## What Changes

- `WorkflowHeader` accepts an optional `surface` override for its border and background.
- The boundary workflow header passes a warm amber surface (`BOUNDARY_WORKFLOW_HEADER` in
  `src/lib/colors.ts`), distinct from the neutral shelf of every board flow header in both themes.
- Its heading, fold control, sticky behaviour and **Not filtered** badge stay unchanged; it changes
  no placement, count, filter, rollup or metric.

Out of scope: changing board flow headers, the boundary workflow's stages, cards or behaviour.

## Capabilities

### Modified Capabilities

- `board-model`: the external-dependencies workflow has its own distinct header surface.

## Impact

- `src/components/WorkflowHeader.tsx`, `src/components/BoundaryWorkflow.tsx`,
  `src/lib/colors.ts`
- `e2e/boundary.spec.ts`
- `docs/reading-a-board.md`, `openspec/specs/board-model/spec.md`
