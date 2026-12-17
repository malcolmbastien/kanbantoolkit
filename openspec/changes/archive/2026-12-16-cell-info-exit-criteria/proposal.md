# Proposal

## Why

A cell's info tooltip showed only its policy, so a reader had to open settings or read each card to
see the steps a cell asks of every card before it can leave. Exit criteria belong in the same cell
info reading, below the policy.

## What Changes

- `LanePolicy` becomes `LaneInfo`, accepting a policy and the cell's exit criteria.
- The info control appears when a cell has a policy, exit criteria, or both.
- The tooltip keeps its **Policy** section when present and adds an **Exit criteria** section below
  it listing the cell's criteria in order; a criteria-only cell shows that section alone.
- The control's accessible name becomes **Lane info**.

Out of scope: changing exit criteria editing, enforcement, card indicators or move behaviour.

## Capabilities

### Modified Capabilities

- `board-model`: a cell's info tooltip lists its exit criteria below its policy.

## Impact

- `src/components/LaneSettings.tsx`, `src/components/board/LaneBox.tsx`
- `e2e/exit-criteria.spec.ts`, `e2e/design.spec.ts`, `e2e/phone/views.spec.ts`
- `docs/{using,data-model-v2}.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
