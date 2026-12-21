# Proposal

## Why

A parent lane’s exit criteria were inherited by every child cell and enforced on every move out of
that child. With Dev carrying criteria and split into Column 1–5, moving a card from Column 1 to
Column 2 refused because the card left Column 1 — even though the move stayed inside Dev.

## What Changes

- A criterion gates only moves that leave the lane listing it. Moving between sibling subcolumns
  inside that lane’s subtree is allowed.
- A subcolumn’s own criteria still apply when moving out of that subcolumn.
- Drag previews, move refusals and the notice’s list of unticked criteria read the same
  leaving-only rule.

Out of scope: backwards moves, entering a cell, WIP policy, and the card’s displayed criteria
checklist (a child still shows its inherited criteria).

## Capabilities

### Modified Capabilities

- `board-model`: exit criteria follow the boundary of the lane that owns them.

## Impact

- `src/domain/exitCriteria.ts`, `src/domain/move.ts`, `src/store.ts`
- `src/domain/exitCriteria.test.ts`, `src/domain/move.test.ts`, `e2e/exit-criteria.spec.ts`
- `docs/using.md`, `docs/data-model-v2.md`, `AGENTS.md`
