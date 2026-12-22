# Proposal

## Why

- **Change parent** sat in the chain section's header, detached from the parent row it edits and
  near the unrelated **Rolls up to** title.

## What Changes

- Place **Change parent** on the immediate parent row itself, after its board chip, while that
  row still opens the parent on click. Choosing it opens the parent picker inline beneath the
  chain as before, and the control switches to **Cancel** while editing.

Out of scope: parent rules, candidates, the chain trail, or the Parent section for items without
a parent.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: Change parent sits on the immediate parent row.

## Impact

- `src/components/ItemPanel.tsx`, `src/components/ItemHierarchySections.tsx`
- `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
