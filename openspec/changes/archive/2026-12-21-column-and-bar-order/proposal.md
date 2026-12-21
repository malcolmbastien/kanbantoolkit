# Proposal

## Why

- Top-level columns and their sub-columns were told apart only by capitals; stepping the top-level
  column name up one type step makes the hierarchy visible at a glance.
- Coordination boards (program and portfolio) drew their secondary-bar controls in a different
  order from team boards, so the reading controls and design actions moved between board types.

## What Changes

- A top-level column name uses the `meta` type step in capitals; sub-column names remain at
  `micro` in normal case. Workflow headers stay on the same `meta` step as top-level column names.
- On program and portfolio boards, the secondary bar uses the team board order: detail and
  connections reading controls first, then the design actions (**Edit objectives** where offered,
  **Edit layout**, **Board settings**; **Save** / **Cancel** during edit mode). Portfolio's
  **Edit objectives** sits before **Board settings**.

Out of scope: changing any permissions, controls offered on each board type, or handheld bar
layout.

## Capabilities

### Modified Capabilities

- `board-model`: top-level column typography and shared secondary-bar order across board types.

## Impact

- `src/components/board/LaneBox.tsx`, `src/components/ManagementBoard.tsx`
- `e2e/design.spec.ts`, `e2e/topbar.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
