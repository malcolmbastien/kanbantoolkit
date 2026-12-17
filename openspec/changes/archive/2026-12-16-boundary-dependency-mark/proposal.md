# Proposal

## Why

The **Dependencies from other boards** workflow header wore a plain orange dot, the same default
mark a board flow without an icon wears. It said nothing about dependencies, and the boundary
workflow is not a customizable flow whose appearance people should edit.

## What Changes

- The boundary header shows a fixed chain-link glyph in amber instead of the orange dot, matching
  the **linked** mark used on the external dependency cards.
- `WorkflowHeader` accepts a fixed `mark` override; the boundary workflow uses it and passes no
  editable colour or icon. It stays out of **Edit layout** pickers and cannot be changed in a
  workspace.
- Its warm amber header surface, heading, fold control, sticky shelf and **Not filtered** badge
  stay unchanged.

Out of scope: changing board flows or adding dependency marks elsewhere.

## Capabilities

### Modified Capabilities

- `board-model`: the external-dependencies workflow carries a fixed, non-customizable dependency
  mark.

## Impact

- `src/components/WorkflowHeader.tsx`, `src/components/BoundaryWorkflow.tsx`
- `e2e/boundary.spec.ts`
- `docs/reading-a-board.md`, `openspec/specs/board-model/spec.md`
