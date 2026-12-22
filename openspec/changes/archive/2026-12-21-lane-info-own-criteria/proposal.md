# Proposal

## Why

- Every sub-column under a lane with exit criteria showed the info icon and an **Exit criteria**
  tooltip listing the parent lane's criteria, as if the sub-column owned them. That repeated the
  parent's information on every child and confused readers.

## What Changes

- Show a lane's info control only for the lane's own policy, its own exit criteria, or both.
- List only the lane's own policy and own exit criteria in that tooltip. Inherited parent criteria
  still apply to cards and the drag preview, where cards name the applying parent with `via <column>`.
- Keep inherited criteria off sub-column headers and tooltips.

Out of scope: inheritance and enforcement, card checklists, drag previews and the info glyph style.

## Capabilities

### Modified Capabilities

- `board-model`: a lane's info control and tooltip describe only that lane's own policy and exit criteria.

## Impact

- `src/components/board/LaneBox.tsx`
- `e2e/exit-criteria.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
