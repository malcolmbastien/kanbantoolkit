# Proposal

## Why

- The program board's **Linked boards** header repeated each band's own **Initiatives flow**
  badge in its roll-up count, adding redundant copy.

## What Changes

- The header states only how many boards roll up there.
- Each linked band keeps its own **Initiatives flow** badge and **Open board** action.

Out of scope: linked-band contents, badges, open actions and the notice below linked boards.

## Capabilities

### Modified Capabilities

- `board-model`: the Linked boards header stops at its roll-up count.

## Impact

- `src/components/ManagementBoard.tsx`
- `e2e/program.spec.ts`
